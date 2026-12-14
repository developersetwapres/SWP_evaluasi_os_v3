<?php

namespace App\Http\Controllers;

use App\Http\Requests\StorePenugasanRequest;
use App\Http\Requests\UpdatePenugasanRequest;
use App\Http\Resources\EvaluatorHomeAssignmentResource;
use App\Http\Resources\EvaluatorOptionResource;
use App\Http\Resources\PenugasanAssignmentOutsourcingResource;
use App\Http\Resources\StatusPenilaianByEvaluatorResource;
use App\Http\Resources\StatusPenilaianByOutsourcingResource;
use App\Models\BobotSkor;
use App\Models\Jabatan;
use App\Models\MasterPegawai;
use App\Models\Outsourcing;
use App\Models\Penugasan;
use App\Models\Siklus;
use App\Services\Penilaian\EvaluationEngineService;
use App\Services\Penilaian\SaranPerbaikanEvaluatorService;
use App\Services\Penugasan\PenugasanDashboardService;
use App\Services\SiklusSelectionService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PenugasanController extends Controller
{
    public function collective(PenugasanDashboardService $service, SiklusSelectionService $siklusSelection, Request $request): Response
    {
        $filters = $request->validate([
            'siklus_uuid' => ['nullable', 'uuid', 'exists:sikluses,uuid'],
            'jabatan_id' => ['nullable', 'integer', 'exists:jabatans,id'],
            'evaluator_uuid' => ['nullable', 'uuid', 'exists:master_pegawais,uuid'],
            'tipe_penilai' => ['nullable', 'in:atasan,penerima_layanan1,penerima_layanan2'],
        ]);
        $siklus = $siklusSelection->selected($request);
        $jabatans = Jabatan::query()->select(['id', 'nama_jabatan'])->whereNot('kode_jabatan', 'UMUM')->orderBy('nama_jabatan')->get();
        $jabatanId = $filters['jabatan_id'] ?? null;

        $tipePenilai = [
            [
                'kode_bobot' => 'penerima_layanan1',
                'nama_bobot' => 'Penerima Layanan 1',
            ],
            [
                'kode_bobot' => 'penerima_layanan2',
                'nama_bobot' => 'Penerima Layanan 2',
            ],
            [
                'kode_bobot' => 'atasan',
                'nama_bobot' => 'Atasan',
            ],
        ];

        $data = [
            'outsourcing' => $siklus ? PenugasanAssignmentOutsourcingResource::collection($service->assignmentOutsourcings($siklus, $jabatanId))->resolve() : [],
            'evaluators' => EvaluatorOptionResource::collection($service->evaluatorOptions())->resolve(),
            'types' => $tipePenilai,
            'jabatans' => $jabatans,
            'selectedJabatanId' => $jabatanId,
            'savedAssignment' => null,
            'selectedEvaluatorInfo' => null,
        ];

        if (! empty($filters['evaluator_uuid']) && ! empty($filters['tipe_penilai']) && $siklus) {
            $pegawai = MasterPegawai::query()->where('uuid', $filters['evaluator_uuid'])->with('user', 'biro')->first();
            if ($pegawai?->user) {
                $assignments = Penugasan::query()->where('siklus_id', $siklus->id)->where('penilai_id', $pegawai->user->id)->where('tipe_penilai', $filters['tipe_penilai']);

                $data['savedAssignment'] = [
                    'count' => (clone $assignments)->count(),
                ];
            }
        }

        return Inertia::render('admin/penugasan/collective', $data);
    }

    public function collectiveAssigned(Request $request): Response
    {
        $filters = $request->validate([
            'siklus_uuid' => ['nullable', 'uuid', 'exists:sikluses,uuid'],
            'evaluator_uuid' => ['required', 'uuid', 'exists:master_pegawais,uuid'],
            'tipe_penilai' => ['required', 'in:atasan,penerima_layanan1,penerima_layanan2'],
        ]);
        $siklus = app(SiklusSelectionService::class)->selected($request);
        $pegawai = MasterPegawai::query()->where('uuid', $filters['evaluator_uuid'])->with('user', 'biro')->firstOrFail();
        $assignments = $siklus && $pegawai->user
            ? Penugasan::query()
            ->with(['outsourcings.jabatan', 'outsourcings.biro'])
            ->where('siklus_id', $siklus->id)
            ->where('penilai_id', $pegawai->user->id)
            ->where('tipe_penilai', $filters['tipe_penilai'])
            ->get()
            : collect();

        $data = [
            'evaluator' => ['name' => $pegawai->name, 'jabatan' => $pegawai->jabatan, 'unit' => $pegawai->biro?->nama_biro],
            'type' => $filters['tipe_penilai'],
            'outsourcing' => $assignments->map(fn(Penugasan $item) => [
                'uuid' => $item->outsourcings?->uuid,
                'name' => $item->outsourcings?->name,
                'jabatan' => $item->outsourcings?->jabatan?->nama_jabatan,
                'unit' => $item->outsourcings?->biro?->nama_biro,
                'status' => $item->status,
            ])->values(),
        ];

        return Inertia::render('admin/penugasan/collective-assigned', $data);
    }

    public function storeCollective(Request $request, SiklusSelectionService $siklusSelection): RedirectResponse
    {
        $data = $request->validate([
            'evaluator_uuid' => ['required', 'uuid', 'exists:master_pegawais,uuid'],
            'tipe_penilai' => ['required', 'string', 'exists:bobot_skors,kode_bobot'],
            'outsourcing_uuids' => ['required', 'array', 'min:1'],
            'outsourcing_uuids.*' => ['required', 'uuid', 'distinct', 'exists:outsourcings,uuid'],
        ]);
        $siklus = $siklusSelection->selected($request) ?? Siklus::where('is_active', true)->firstOrFail();
        $pegawai = MasterPegawai::query()->where('uuid', $data['evaluator_uuid'])->with('user')->firstOrFail();
        if (! $pegawai->user) {
            throw ValidationException::withMessages(['evaluator_uuid' => "Evaluator {$pegawai->name} belum memiliki akun."]);
        }
        $bobot = BobotSkor::where('kode_bobot', $data['tipe_penilai'])->firstOrFail();
        $outsourcings = Outsourcing::whereIn('uuid', $data['outsourcing_uuids'])->where('is_active', true)->get();
        if ($outsourcings->count() !== count($data['outsourcing_uuids'])) {
            throw ValidationException::withMessages(['outsourcing_uuids' => 'Satu atau lebih OS tidak aktif atau tidak ditemukan.']);
        }
        DB::transaction(function () use ($outsourcings, $siklus, $pegawai, $bobot): void {
            foreach ($outsourcings as $outsourcing) {
                Penugasan::updateOrCreate(
                    ['siklus_id' => $siklus->id, 'outsourcing_id' => $outsourcing->id, 'tipe_penilai' => $bobot->kode_bobot],
                    ['penilai_id' => $pegawai->user->id, 'bobot_skor_id' => $bobot->id],
                );
            }
        });
        return back()->with('success', 'Penugasan peer kolektif berhasil disimpan.');
    }

    /**
     * Display a listing of the resource.
     */
    public function index(
        PenugasanDashboardService $service,
        SiklusSelectionService $siklusSelection,
        Request $request
    ): Response {
        $request->validate([
            'siklus_uuid' => ['nullable', 'uuid', 'exists:sikluses,uuid'],
            'jabatan_id' => ['nullable', 'integer', 'exists:jabatans,id'],
            'kode_biro' => ['nullable', 'string', 'exists:biros,kode_biro'],
        ]);
        $siklus = $siklusSelection->selected($request);

        if (! $siklus) {
            return Inertia::render('admin/penugasan/page', [
                'outsourcing' => [],
                'evaluators' => [],
                'message' => 'Tidak ada siklus tersedia',
            ]);
        }

        $data = [
            'outsourcing' => PenugasanAssignmentOutsourcingResource::collection(
                $service->assignmentOutsourcings($siklus, $request->integer('jabatan_id') ?: null, $request->string('kode_biro')->toString() ?: null)
            )->resolve(),
            'evaluators' => EvaluatorOptionResource::collection(
                $service->evaluatorOptions()
            )->resolve(),
            ...$service->assignmentFilters(),
            'selectedJabatanId' => $request->input('jabatan_id', ''),
            'selectedKodeBiro' => $request->input('kode_biro', ''),
        ];

        return Inertia::render('admin/penugasan/page', $data);
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create()
    {
        //
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(StorePenugasanRequest $request, Outsourcing $outsourcing): RedirectResponse
    {
        DB::transaction(function () use ($outsourcing, $request) {

            $siklus = Siklus::where('is_active', 1)->firstOrFail();
            $validated = $request->validated();
            $tipePenilais = array_keys($validated);

            $bobotSkors = BobotSkor::select(['id', 'kode_bobot'])
                ->whereIn('kode_bobot', $tipePenilais)
                ->get()
                ->keyBy('kode_bobot');

            $penilaiUserIds = MasterPegawai::select(['id', 'nip', 'name', 'uuid'])
                ->whereIn('uuid', array_values($validated))
                ->with('user:id,userable_id,userable_type')
                ->get()
                ->keyBy('uuid')
                ->map(function (MasterPegawai $pegawai): int {
                    if (! $pegawai->user) {
                        throw ValidationException::withMessages([
                            'penilai' => "Pegawai {$pegawai->name} belum memiliki akun evaluator.",
                        ]);
                    }

                    return $pegawai->user->id;
                });

            foreach ($validated as $tipePenilai => $penilaiUuid) {
                if (! $bobotSkors->has($tipePenilai)) {
                    throw ValidationException::withMessages([
                        $tipePenilai => "Bobot untuk tipe penilai {$tipePenilai} belum dikonfigurasi.",
                    ]);
                }

                Penugasan::updateOrCreate(
                    [
                        'siklus_id' => $siklus->id,
                        'outsourcing_id' => $outsourcing->id,
                        'tipe_penilai' => $tipePenilai,
                    ],
                    [
                        'penilai_id' => $penilaiUserIds->get($penilaiUuid),
                        'bobot_skor_id' => $bobotSkors->get($tipePenilai)->id,
                    ]
                );
            }
        });

        return back()->with('success', 'Penugasan penilai berhasil dibuat.');
    }

    /**
     * Display the specified resource.
     */
    public function show(Penugasan $penugasan)
    {
        //
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(Penugasan $penugasan)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(UpdatePenugasanRequest $request, Penugasan $penugasan)
    {
        //
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Penugasan $penugasan)
    {
        //
    }

    public function homex(PenugasanDashboardService $service): Response
    {
        $siklus = $service->activeSiklus();

        $data = [
            'penugasanPeer' => EvaluatorHomeAssignmentResource::collection(
                $service->evaluatorHomeAssignments(Auth::user())
            )->resolve(),
            'siklusAktif' => $siklus?->title ?? 'Tidak ada siklus aktif',
        ];

        return Inertia::render('evaluator/page', $data);
    }

    public function home(EvaluationEngineService $evaluationEngine): Response
    {
        $user = Auth::user();

        // 1. Ambil semua penugasan milik user login (lengkap untuk hitung nilai)
        $myPenugasans = $user
            ->penugasan()
            ->with([
                'siklus',
                'outsourcings.jabatan',
                'penilaian.indikator.pilar.bobotSkor',
                'bobotSkor',
                'evaluators.userable',
            ])
            ->whereHas('siklus', fn($q) => $q->where('is_active', false))
            ->get();

        // 2. Group berdasarkan siklus
        $semesterHistory = $myPenugasans
            ->groupBy('siklus_id')
            ->map(function ($penugasanBySiklus) use ($evaluationEngine) {
                $siklus = $penugasanBySiklus->first()->siklus;


                // 3. Di dalam siklus, group lagi berdasarkan outsourcing
                $employees = $penugasanBySiklus
                    ->groupBy('outsourcing_id')
                    ->map(function ($penugasanByOutsourcing) use ($evaluationEngine) {
                        $first = $penugasanByOutsourcing->first();

                        return [
                            'id' => $first->outsourcings->id,
                            'uuid' => $first->uuid,
                            'outsourcings' => [
                                'name' => $first->outsourcings->name,
                                'jabatan' => optional($first->outsourcings->jabatan)->nama_jabatan,
                                'image' => $first->outsourcings->image,
                            ],
                            'status' => $first->status,
                            'tipe_penilai' => $first->tipe_penilai,
                            'score' => $evaluationEngine->calculateRawScore($first),
                        ];
                    })
                    ->values();


                return [
                    'id' => $siklus->uuid,
                    'name' => $siklus->title,
                    'period' => sprintf(
                        '%s - %s',
                        optional($siklus->tanggal_mulai)->translatedFormat('F Y'),
                        optional($siklus->tanggal_selesai)->translatedFormat('F Y'),
                    ),
                    'status' => $siklus->is_active ? 'active' : 'completed',
                    'employees' => $employees,
                ];
            })
            ->values();

        //----------------------------------------------------------

        /** @var Outsourcing $outsourcing */
        $outsourcing = $user->userable;

        $siklusAktif = Siklus::query()
            ->select(['id', 'title'])
            ->where('is_active', true)
            ->first();

        if (! $siklusAktif) {
            $typeUser = Auth::user()->userable_type === Outsourcing::class ? 'outsourcing' : 'pegawai';

            return Inertia::render('evaluator/page', [
                'semesterHistory' => $semesterHistory,
                'penugasanPeer' => [],
                'resultScore' => null,
                'resultScoreHistory' => null,
                'typeUser' => $typeUser,
                'siklusAktif' => 'Tidak ada siklus aktif',
            ]);
        }

        $evaluatorsHistory = Penugasan::query()
            ->where('outsourcing_id', $outsourcing->id)
            ->whereNot('siklus_id', $siklusAktif->id)
            ->with([
                'bobotSkor',
                'evaluators.userable',
                'penilaian.indikator.pilar.bobotSkor',
            ])
            ->get();

        $penugasan = Penugasan::query()
            ->where('outsourcing_id', $outsourcing->id)
            ->where('siklus_id', $siklusAktif->id)
            ->with([
                'bobotSkor',
                'evaluators.userable',
                'penilaian.indikator.pilar.bobotSkor',
            ])
            ->get();


        $hasil = $evaluationEngine->calculate($penugasan)['evaluators'];

        $hasilHistory = $evaluatorsHistory
            ->groupBy('siklus_id')
            ->map(function ($penugasanBySiklus) use ($evaluationEngine) {
                $siklus = $penugasanBySiklus->first()->siklus;

                $evaluators = $evaluationEngine->calculate($penugasanBySiklus)['evaluators'];

                return [
                    'id' => $siklus->uuid,
                    'name' => $siklus->title,
                    'period' => sprintf(
                        '%s - %s',
                        optional($siklus->tanggal_mulai)->translatedFormat('F Y'),
                        optional($siklus->tanggal_selesai)->translatedFormat('F Y')
                    ),
                    'status' => $siklus->is_active ? 'active' : 'completed',
                    'evaluators' => $evaluators,
                ];
            })
            ->values();

        $typeUser = Auth::user()->userable_type === Outsourcing::class ? 'outsourcing' : 'pegawai';

        $data = [
            'semesterHistory' => $semesterHistory,
            'penugasanPeer' => Auth::user()->penugasan()
                ->select(['id', 'outsourcing_id', 'siklus_id', 'status', 'uuid', 'tipe_penilai'])
                ->whereHas('siklus', fn($q) => $q->where('is_active', true))
                ->with([
                    'outsourcings:id,uuid,image,name,jabatan_id',
                    'outsourcings.jabatan:id,nama_jabatan',
                ])
                ->get()
                ->map(fn(Penugasan $item) => [
                    'id' => $item->id,
                    'uuid' => $item->uuid,
                    'status' => $item->status,
                    'tipe_penilai' => $item->tipe_penilai,
                    'outsourcings' => [
                        'uuid' => $item->outsourcings->uuid,
                        'image' => $item->outsourcings->image,
                        'name' => $item->outsourcings->name,
                        'jabatan' => $item->outsourcings->jabatan?->nama_jabatan,
                    ],
                ])
                ->values(),
            'resultScore' => $typeUser == 'outsourcing' ? $hasil : null,
            'resultScoreHistory' => $typeUser == 'outsourcing' ? $hasilHistory : null,
            'typeUser' => $typeUser,
            'siklusAktif' => $siklusAktif->title
        ];

        return Inertia::render('evaluator/page', $data);
    }

    public function byOutsourcings(
        PenugasanDashboardService $service,
        SiklusSelectionService $siklusSelection,
        Request $request
    ): Response {
        $request->validate([
            'siklus_uuid' => ['nullable', 'uuid', 'exists:sikluses,uuid'],
        ]);

        return Inertia::render('admin/statuspenilaian/ETXpenilaianByOutsourcing', [
            'outsourcings' => StatusPenilaianByOutsourcingResource::collection(
                $service->statusByOutsourcings($siklusSelection->selected($request)?->id)
            )->resolve(),
        ]);
    }

    public function byEvaluators(
        PenugasanDashboardService $service,
        SiklusSelectionService $siklusSelection,
        Request $request
    ): Response {
        $request->validate([
            'siklus_uuid' => ['nullable', 'uuid', 'exists:sikluses,uuid'],
        ]);

        return Inertia::render('admin/statuspenilaian/ETXpenilaianByEvaluator', [
            'evaluators' => StatusPenilaianByEvaluatorResource::collection(
                $service->statusByEvaluators($siklusSelection->selected($request)?->id)
            )->resolve(),
        ]);
    }

    public function statusPenilaian(
        PenugasanDashboardService $service,
        SiklusSelectionService $siklusSelection,
        Request $request
    ): Response {
        $request->validate([
            'siklus_uuid' => ['nullable', 'uuid', 'exists:sikluses,uuid'],
        ]);
        $siklusId = $siklusSelection->selected($request)?->id;

        $data = [
            'byOutsourcings' => StatusPenilaianByOutsourcingResource::collection(
                $service->statusByOutsourcings($siklusId)
            )->resolve(),
            'byEvaluators' => StatusPenilaianByEvaluatorResource::collection(
                $service->statusByEvaluators($siklusId)
            )->resolve(),
        ];

        return Inertia::render('admin/statuspenilaian/page', $data);
    }

    public function reset(Penugasan $penugasan): RedirectResponse
    {
        $penugasan->penilaian()->delete();

        $penugasan->update([
            'catatan' => null,
            'status' => 'incomplete',
        ]);

        return back()->with('success', 'Penugasan berhasil direset.');
    }

    public function saranPerbaikan(
        SaranPerbaikanEvaluatorService $service,
        Request $request,
        SiklusSelectionService $siklusSelection
    ): Response {
        $request->validate([
            'jabatan_id' => ['nullable', 'integer', 'exists:jabatans,id'],
            'siklus_uuid' => ['nullable', 'uuid', 'exists:sikluses,uuid'],
        ]);

        $jabatanId = $request->filled('jabatan_id')
            ? $request->integer('jabatan_id')
            : Jabatan::where('kode_jabatan', 'DESAINER_GRAFIS')->value('id');

        $siklusId = $siklusSelection->selected($request)?->id;

        $data = [
            'Outsourcings' => $service->saran($jabatanId, $siklusId),

            'allJabatan' => Jabatan::select('id', 'nama_jabatan')
                ->whereNot('kode_jabatan', 'UMUM')
                ->orderBy('nama_jabatan')
                ->get(),

            'selectedJabatanId' => (string) $jabatanId,
        ];

        return Inertia::render('admin/saranperbaikan/page', $data);
    }

    public function exportSaranPerbaikan(
        SaranPerbaikanEvaluatorService $service,
        Request $request,
        SiklusSelectionService $siklusSelection
    ): Response {
        $request->validate([
            'siklus_uuid' => ['nullable', 'uuid', 'exists:sikluses,uuid'],
        ]);
        $siklusId = $siklusSelection->selected($request)?->id;

        return Inertia::render('exportexcel/exportSaranPerbaikan', [
            'outsourcings' => $service->saran(null, $siklusId),
        ]);
    }
}

<?php

namespace App\Services\Penugasan;

use App\Models\MasterPegawai;
use App\Models\Biro;
use App\Models\Jabatan;
use App\Models\Outsourcing;
use App\Models\Penugasan;
use App\Models\Siklus;
use App\Models\User;
use Illuminate\Database\Eloquent\Relations\MorphTo;
use Illuminate\Support\Collection;

class PenugasanDashboardService
{
    public function activeSiklus(): ?Siklus
    {
        return Siklus::select(['id', 'title'])
            ->where('is_active', true)
            ->first();
    }

    public function assignmentOutsourcings(Siklus $siklus, ?int $jabatanId = null, ?string $kodeBiro = null): Collection
    {
        return Outsourcing::query()
            ->select(['id', 'uuid', 'image', 'name', 'jabatan_id', 'kode_biro'])
            ->where('is_active', true)
            ->when($jabatanId, fn ($query) => $query->where('jabatan_id', $jabatanId))
            ->when($kodeBiro, fn ($query) => $query->where('kode_biro', $kodeBiro))
            ->with([
                'jabatan:id,nama_jabatan',
                'biro:kode_biro,nama_biro',
                'penugasan' => fn ($query) => $query
                    ->select(['id', 'uuid', 'siklus_id', 'outsourcing_id', 'penilai_id', 'tipe_penilai', 'status'])
                    ->where('siklus_id', $siklus->id)
                    ->with([
                        'evaluators' => fn ($evaluatorQuery) => $evaluatorQuery
                            ->select(['id', 'email', 'userable_id', 'userable_type', 'nip']),
                        'evaluators.userable' => fn (MorphTo $morphTo) => $morphTo->constrain([
                            Outsourcing::class => fn($query) => $query
                                ->select(['id', 'uuid', 'nip', 'name', 'image', 'jabatan_id'])
                                ->with('jabatan:id,nama_jabatan'),
                            MasterPegawai::class => fn($query) => $query
                                ->select(['id', 'uuid', 'nip', 'name', 'image', 'jabatan']),
                        ]),
                    ]),
            ])
            ->orderBy('name')
            ->get();
    }

    public function assignmentFilters(): array
    {
        return [
            'jabatans' => Jabatan::query()->select(['id', 'nama_jabatan'])
                ->whereNot('kode_jabatan', 'UMUM')->orderBy('nama_jabatan')->get(),
            'units' => Biro::query()->select(['kode_biro', 'nama_biro'])
                ->whereIn('kode_biro', Outsourcing::query()->where('is_active', true)->whereNotNull('kode_biro')->select('kode_biro')->distinct())
                ->orderBy('nama_biro')->get(),
        ];
    }

    public function evaluatorOptions(): Collection
    {
        return MasterPegawai::query()
            ->select(['id', 'name', 'image', 'jabatan', 'kode_biro', 'kode_unit', 'uuid'])
            ->where('kode_unit', '02')
            ->with('biro:kode_biro,nama_biro')
            ->orderBy('name')
            ->get();
    }

    public function evaluatorHomeAssignments(User $user): Collection
    {
        return $user->penugasan()
            ->select(['id', 'outsourcing_id', 'siklus_id', 'status', 'uuid', 'tipe_penilai'])
            ->whereHas('siklus', fn ($query) => $query->where('is_active', true))
            ->with([
                'siklus:id,title',
                'outsourcings:id,uuid,image,name,jabatan_id',
                'outsourcings.jabatan:id,nama_jabatan',
            ])
            ->orderBy('status')
            ->get();
    }

    public function statusByOutsourcings(?int $siklusId = null): Collection
    {
        $siklusId ??= $this->activeSiklus()?->id;

        return Outsourcing::query()
            ->select(['id', 'uuid', 'name', 'image', 'jabatan_id', 'is_active'])
            ->where('is_active', true)
            ->with([
                'jabatan:id,nama_jabatan',
                'penugasan' => fn ($query) => $query
                    ->select(['id', 'siklus_id', 'outsourcing_id', 'penilai_id', 'tipe_penilai', 'status'])
                    ->where('siklus_id', $siklusId)
                    ->with([
                        'evaluators' => fn ($evaluatorQuery) => $evaluatorQuery
                            ->select(['id', 'email', 'userable_id', 'userable_type', 'nip']),
                        'evaluators.userable' => fn (MorphTo $morphTo) => $morphTo->constrain([
                            Outsourcing::class => fn($query) => $query
                                ->select(['id', 'uuid', 'nip', 'name', 'image']),
                            MasterPegawai::class => fn($query) => $query
                                ->select(['id', 'uuid', 'nip', 'name', 'image']),
                        ]),
                    ]),
            ])
            ->orderBy('name')
            ->get();
    }

    public function statusByEvaluators(?int $siklusId = null): Collection
    {
        $siklusId ??= $this->activeSiklus()?->id;

        return Penugasan::query()
            ->select(['id', 'siklus_id', 'status', 'outsourcing_id', 'penilai_id', 'tipe_penilai'])
            ->where('siklus_id', $siklusId)
            ->with([
                'outsourcings:id,name,uuid,image,jabatan_id,nip',
                'outsourcings.jabatan:id,nama_jabatan',
                'evaluators' => fn ($query) => $query
                    ->select(['id', 'email', 'userable_id', 'userable_type', 'nip']),
                'evaluators.userable' => fn (MorphTo $morphTo) => $morphTo->constrain([
                    Outsourcing::class => fn($query) => $query
                        ->select(['id', 'uuid', 'nip', 'name', 'image']),
                    MasterPegawai::class => fn($query) => $query
                        ->select(['id', 'uuid', 'nip', 'name', 'image']),
                ]),
            ])
            ->get();
    }
}

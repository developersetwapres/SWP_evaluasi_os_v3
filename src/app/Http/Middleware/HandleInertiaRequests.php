<?php

namespace App\Http\Middleware;

use App\Models\MasterPegawai;
use App\Models\Outsourcing;
use App\Services\SiklusSelectionService;
use Illuminate\Http\Request;
use Inertia\Middleware;
use Illuminate\Database\Eloquent\Relations\MorphTo;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();

        if ($user) {
            $user->load([
                'userable' => function (MorphTo $morphTo): void {
                    $morphTo->constrain([
                        MasterPegawai::class => fn($query) => $query
                            ->select(['id', 'uuid', 'nip', 'name', 'image', 'jabatan', 'kode_biro'])
                            ->with('biro:kode_biro,nama_biro'),
                        Outsourcing::class => fn($query) => $query
                            ->select(['id', 'uuid', 'nip', 'name', 'image', 'jabatan_id', 'kode_biro'])
                            ->with([
                                'jabatan:id,nama_jabatan',
                                'biro:kode_biro,nama_biro',
                            ]),
                    ]);
                },
            ]);
        }

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $user,
            ],
            'adminSikluses' => fn() => $user
                ? app(SiklusSelectionService::class)->options()
                : [],
            'adminSelectedSiklusUuid' => fn() => $user
                ? (string) (app(SiklusSelectionService::class)->selected($request)?->uuid ?? '')
                : '',
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
            'flash' => [
                'pathTemp' => fn() => $request->session()->get('pathTemp'),
                'success' => fn() => $request->session()->get('success'),
                'error' => fn() => $request->session()->get('error'),
            ],
        ];
    }
}

<?php

namespace App\Services;

use App\Models\Siklus;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Request;

class SiklusSelectionService
{
    /**
     * @return Collection<int, Siklus>
     */
    public function options(): Collection
    {
        return Siklus::query()
            ->select(['id', 'title', 'is_active', 'uuid'])
            ->orderByDesc('tanggal_mulai')
            ->get();
    }

    public function selected(Request $request): ?Siklus
    {
        $requestedUuid = $request->query('siklus_uuid');

        if ($requestedUuid !== null) {
            if (! is_string($requestedUuid)) {
                return null;
            }

            return Siklus::query()->where('uuid', $requestedUuid)->first();
        }

        return Siklus::query()
            ->where('is_active', true)
            ->first()
            ?? Siklus::query()->orderByDesc('id')->first();
    }
}

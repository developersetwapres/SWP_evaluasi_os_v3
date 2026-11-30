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
            ->orderByDesc('id')
            ->get();
    }

    public function selected(Request $request): ?Siklus
    {
        $requestedId = $request->query('siklus_id');

        if ($requestedId !== null) {
            if (! is_string($requestedId) && ! is_int($requestedId)) {
                return null;
            }

            $id = filter_var($requestedId, FILTER_VALIDATE_INT);

            return $id === false ? null : Siklus::query()->find($id);
        }

        return Siklus::query()
            ->where('is_active', true)
            ->first()
            ?? Siklus::query()->orderByDesc('id')->first();
    }
}

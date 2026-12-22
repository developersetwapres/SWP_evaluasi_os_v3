<?php

namespace Database\Seeders;

use App\Models\Siklus;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class SiklusSemesterI2025Seeder extends Seeder
{
    public function run(): void
    {
        Siklus::firstOrCreate(
            [
                'title' => 'Semester I tahun 2025',
            ],
            [
                'uuid' => Str::uuid(),
                'tanggal_mulai' => '2025-01-01',
                'tanggal_selesai' => '2025-06-30',
                'is_active' => false,
            ]
        );
    }
}

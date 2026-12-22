<?php

namespace Database\Seeders;

use App\Models\BobotSkor;
use Illuminate\Database\Seeder;

class BobotSkorPenerimaLayananSeeder extends Seeder
{
    public function run(): void
    {
        BobotSkor::updateOrCreate(
            [
                'kode_bobot' => 'penerima_layanan',
            ],
            [
                'siklus_id' => 1,
                'title' => 'Penilai Penerima Layanan',
                'bobot' => 30.00,
            ]
        );
    }
}

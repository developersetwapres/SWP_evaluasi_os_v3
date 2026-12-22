<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement("
            ALTER TABLE penugasans
            MODIFY tipe_penilai ENUM(
                'atasan',
                'penerima_layanan1',
                'penerima_layanan2',
                'penerima_layanan',
                'teman_setingkat'
            ) NOT NULL
        ");
    }

    public function down(): void
    {
        // Pastikan tidak ada data dengan tipe berikut
        // sebelum rollback migration.
        DB::statement("
            ALTER TABLE penugasans
            MODIFY tipe_penilai ENUM(
                'atasan',
                'penerima_layanan1',
                'penerima_layanan2'
            ) NOT NULL
        ");
    }
};

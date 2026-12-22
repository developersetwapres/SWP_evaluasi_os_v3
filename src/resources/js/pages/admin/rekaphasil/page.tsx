'use client';

import { Link, router, usePage } from '@inertiajs/react';
import { BarChart3, Download, Eye, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import exportToExcel from '@/components/penilaian/exportToExcel';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { dashboard } from '@/routes';
import { exportMentahan, rekapaspekevaluator } from '@/routes/os';
import { getScoreColor } from '@/utils/score';
import type { EvaluatorScore, RekapHasilPageProps, RekapResult } from '@/types';

export default function ResultsRecapPage({
    evaluationResults,
    filters,
    units,
}: RekapHasilPageProps) {
    const { adminSikluses, adminSelectedSiklusUuid } = usePage().props;
    const [searchTerm, setSearchTerm] = useState(filters.search);
    const [filterUnit, setFilterUnit] = useState(filters.kodeBiro ?? 'all');
    const results = evaluationResults ?? [];

    const selectedSiklusUuidForUrl = adminSikluses.some(
        (siklus) => siklus.uuid === adminSelectedSiklusUuid && siklus.is_active,
    )
        ? null
        : adminSelectedSiklusUuid || null;

    const visitWithFilters = (nextSearch: string, nextKodeBiro: string) => {
        router.get(
            dashboard.url({
                query: {
                    siklus_uuid: selectedSiklusUuidForUrl,
                    search: nextSearch || null,
                    kode_biro: nextKodeBiro === 'all' ? null : nextKodeBiro,
                },
            }),
            {},
            {
                only: ['evaluationResults', 'filters', 'units'],
                preserveScroll: true,
                replace: true,
            },
        );
    };

    useEffect(() => {
        const searchTimeout = window.setTimeout(() => {
            if (searchTerm !== filters.search) {
                visitWithFilters(searchTerm, filterUnit);
            }
        }, 300);

        return () => window.clearTimeout(searchTimeout);
    }, [filterUnit, filters.search, searchTerm]);

    return (
        <div className="space-y-6">
            {/* Header Card */}
            <Card className="bg-linear-to-r from-purple-500 to-indigo-600 text-white">
                <CardHeader>
                    <CardTitle className="flex items-center space-x-2 text-2xl">
                        <BarChart3 className="h-6 w-6" />
                        <span>Ringkasan Evaluasi</span>
                    </CardTitle>
                    <CardDescription className="text-purple-100">
                        Lihat hasil akhir evaluasi dari berbagai penilai,
                        termasuk skor total dan grafik performa.
                    </CardDescription>
                </CardHeader>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Rekap Hasil Penilaian</CardTitle>
                    <CardDescription>
                        Ringkasan nilai kinerja hasil akumulasi penilaian dari
                        seluruh evaluator.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {/* Filters */}
                    <div className="mb-6 flex flex-col gap-4 sm:flex-row">
                        <div className="relative flex-1">
                            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 transform text-gray-400" />
                            <Input
                                placeholder="Cari pegawai atau unit..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10"
                            />
                        </div>

                        <Select
                            value={filterUnit}
                            onValueChange={(nextKodeBiro) => {
                                setFilterUnit(nextKodeBiro);
                                visitWithFilters(searchTerm, nextKodeBiro);
                            }}
                        >
                            <SelectTrigger className="w-full sm:w-48">
                                <SelectValue placeholder="Filter Unit" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">
                                    Semua Unit Kerja
                                </SelectItem>
                                {units.map((unit) => (
                                    <SelectItem
                                        key={unit.kodeBiro}
                                        value={unit.kodeBiro}
                                    >
                                        {unit.namaBiro ?? unit.kodeBiro}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Button
                            className="flex items-center space-x-2 bg-green-800 hover:bg-green-900"
                            onClick={() => exportToExcel(results)}
                        >
                            <Download className="h-4 w-4" />
                            <span>Export Rekap Hasil</span>
                        </Button>

                        <Link
                            className="flex items-center gap-2 space-x-2 rounded-md bg-green-800 px-4 py-1.5 text-sm text-white hover:bg-green-900"
                            href={exportMentahan.url({
                                query: {
                                    siklus_uuid: selectedSiklusUuidForUrl,
                                },
                            })}
                        >
                            <Download className="h-4 w-4" />
                            <span>Export by Row</span>
                        </Link>
                    </div>

                    {/* Results Grid */}
                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {results.map((result: RekapResult) => (
                            <Card
                                key={result.id}
                                className="gap-0 transition-shadow hover:shadow-lg"
                            >
                                <CardHeader className="pb-3">
                                    <div className="flex items-start justify-between">
                                        <div className="flex items-center space-x-3">
                                            <img
                                                src={
                                                    result.image
                                                        ? result.image
                                                        : '/placeholder.svg'
                                                }
                                                alt={result.name}
                                                className="h-12 w-12 rounded-full border-2 border-blue-100 object-cover"
                                            />

                                            <div>
                                                <CardTitle className="text-lg">
                                                    {result.name}
                                                </CardTitle>
                                                <CardDescription>
                                                    {result.biro} •{' '}
                                                    {result.jabatan}
                                                </CardDescription>
                                            </div>
                                        </div>
                                        <Badge
                                            variant={
                                                result.status === 'completed'
                                                    ? 'default'
                                                    : 'secondary'
                                            }
                                        >
                                            {result.status === 'completed'
                                                ? 'Selesai'
                                                : 'Progress'}
                                        </Badge>
                                    </div>
                                </CardHeader>

                                <CardContent className="space-y-4">
                                    {/* Weighted Overall Score */}
                                    <div className="rounded-lg bg-gray-50 p-4 text-center">
                                        <div
                                            className={`text-3xl font-bold ${getScoreColor(result.finalTotalScore)}`}
                                        >
                                            {result?.finalTotalScore}
                                        </div>
                                        {/* <p className="mt-1 text-sm text-gray-600">
                                            Nilai Akhir
                                        </p>
                                        <p className="text-xs text-gray-500">
                                            {getScoreLabel(
                                                result.finalTotalScore,
                                            )}
                                        </p> */}
                                        <Progress
                                            value={
                                                (result.finalTotalScore / 4) *
                                                100
                                            }
                                            className="mt-2 h-2"
                                        />
                                    </div>

                                    {/* Evaluators */}
                                    <div className="space-y-2">
                                        <h4 className="text-sm font-medium">
                                            Penilai (
                                            {result?.evaluatorScores?.length}
                                            ):
                                        </h4>
                                        <div className="space-y-1">
                                            {result?.evaluatorScores?.map(
                                                (
                                                    evaluator: EvaluatorScore,
                                                    index: number,
                                                ) => (
                                                    <div
                                                        key={index}
                                                        className="flex items-center justify-between text-xs"
                                                    >
                                                        <span className="text-gray-600">
                                                            {evaluator?.type ===
                                                            'atasan'
                                                                ? 'Atasan'
                                                                : evaluator?.type ===
                                                                        'penerima_layanan1' ||
                                                                    evaluator?.type ===
                                                                        'penerima_layanan2'
                                                                  ? 'Penerima Layanan'
                                                                  : 'Teman Setingkat'}
                                                        </span>
                                                        <div className="flex items-center space-x-2 font-mono">
                                                            <span
                                                                className={`font-medium ${getScoreColor(evaluator?.averageScore)}`}
                                                            >
                                                                {evaluator?.averageScore?.toFixed(
                                                                    1,
                                                                )}
                                                            </span>
                                                            <span>
                                                                {' × '}{' '}
                                                                {evaluator?.bobot *
                                                                    100 +
                                                                    '%'}
                                                            </span>
                                                            <span>
                                                                {' = '}{' '}
                                                                {
                                                                    evaluator?.weightedScore
                                                                }
                                                            </span>
                                                        </div>
                                                    </div>
                                                ),
                                            )}
                                        </div>
                                    </div>

                                    <Link
                                        href={rekapaspekevaluator.url(
                                            result.uuid,
                                            {
                                                query: {
                                                    siklus_uuid:
                                                        selectedSiklusUuidForUrl,
                                                },
                                            },
                                        )}
                                        className="flex w-full items-center justify-center gap-2 space-x-2 rounded-md border py-1.5 text-center text-sm font-medium whitespace-nowrap hover:bg-gray-100"
                                    >
                                        <Eye className="h-4 w-4" />
                                        <span>Lihat Detail</span>
                                    </Link>
                                </CardContent>
                            </Card>
                        ))}
                    </div>

                    {results.length === 0 && (
                        <Card className="py-12 text-center">
                            <CardContent>
                                <BarChart3 className="mx-auto mb-4 h-12 w-12 text-gray-400" />
                                <h3 className="mb-2 text-lg font-medium text-gray-900">
                                    Tidak ada hasil ditemukan
                                </h3>
                                <p className="text-gray-500">
                                    Coba ubah filter atau kata kunci pencarian
                                </p>
                            </CardContent>
                        </Card>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

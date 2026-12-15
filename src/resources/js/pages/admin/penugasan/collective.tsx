'use client';

import { useMemo, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import { Check, Search, UsersRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import type { AssignmentEvaluator, PenugasanPeer } from '@/types';
import { collective, collectiveAssigned, index } from '@/routes/penugasan';

type Props = {
    evaluators: AssignmentEvaluator[];
    outsourcing: PenugasanPeer[];
    types: {
        kode_bobot: string;
        nama_bobot: string;
    }[];
    jabatans: { id: number; nama_jabatan: string }[];
    selectedJabatanId: number | null;
    savedAssignment: {
        count: number;
    } | null;
};

export default function CollectivePeerAssignment({
    evaluators,
    outsourcing,
    types,
    jabatans,
    selectedJabatanId,
    savedAssignment,
}: Props) {
    const { adminSelectedSiklusUuid } = usePage().props;
    const [evaluator, setEvaluator] = useState('');
    const [type, setType] = useState('');
    const [selected, setSelected] = useState<string[]>([]);
    const [search, setSearch] = useState('');
    const [busy, setBusy] = useState(false);
    const [evaluatorDialog, setEvaluatorDialog] = useState(false);
    const [evaluatorSearch, setEvaluatorSearch] = useState('');
    const [jabatan, setJabatan] = useState(
        selectedJabatanId ? String(selectedJabatanId) : '',
    );

    const visible = useMemo(
        () =>
            outsourcing.filter((os) =>
                `${os.name} ${os.biro ?? ''} ${os.nama_jabatan}`
                    .toLowerCase()
                    .includes(search.toLowerCase()),
            ),
        [outsourcing, search],
    );

    const matchingEvaluators = useMemo(
        () =>
            evaluators.filter((item) =>
                `${item.name} ${item.biro?.nama_biro ?? ''} ${item.jabatan ?? ''}`
                    .toLowerCase()
                    .includes(evaluatorSearch.toLowerCase()),
            ),
        [evaluators, evaluatorSearch],
    );

    const selectedEvaluator = evaluators.find(
        (item) => item.uuid === evaluator,
    );

    const refreshSavedCount = (
        evaluatorUuid: string,
        evaluatorType: string,
    ) => {
        router.get(
            collective.url(),
            {
                siklus_uuid: adminSelectedSiklusUuid,
                jabatan_id: jabatan || undefined,
                evaluator_uuid: evaluatorUuid || undefined,
                tipe_penilai: evaluatorType || undefined,
            },
            {
                preserveState: true,
                preserveScroll: true,
                only: ['savedAssignment'],
            },
        );
    };

    const changeJabatan = (value: string) => {
        setJabatan(value);
        setSelected([]);
        router.get(
            collective.url(),
            {
                siklus_uuid: adminSelectedSiklusUuid,
                jabatan_id: value || undefined,
            },
            {
                preserveState: true,
                preserveScroll: true,
                only: ['outsourcing', 'selectedJabatanId'],
            },
        );
    };

    const toggle = (uuid: string) =>
        setSelected((current) =>
            current.includes(uuid)
                ? current.filter((id) => id !== uuid)
                : [...current, uuid],
        );

    const submit = () => {
        setBusy(true);
        router.post(
            collective.url(),
            {
                evaluator_uuid: evaluator,
                tipe_penilai: type,
                outsourcing_uuids: selected,
                siklus_uuid: adminSelectedSiklusUuid,
            },
            {
                onFinish: () => setBusy(false),
                onSuccess: () => setSelected([]),
            },
        );
    };

    return (
        <div className="space-y-6">
            <Card className="bg-linear-to-r from-indigo-500 to-purple-600 text-white">
                <CardHeader className="flex flex-row items-center justify-between gap-4">
                    <div>
                        <CardTitle className="text-2xl">
                            Penugasan Evaluator Kolektif
                        </CardTitle>
                        <CardDescription className="text-indigo-100">
                            Pilih evaluator, jenis penilaian, lalu centang semua
                            outsourcing yang akan dinilai.
                        </CardDescription>
                    </div>

                    <Button
                        asChild
                        className="shrink-0 rounded-xl bg-white px-4 py-2.5 font-semibold text-indigo-700 shadow-sm transition-all hover:bg-indigo-50"
                    >
                        <Link href={index.url()}>Penugasan Evaluator</Link>
                    </Button>
                </CardHeader>
            </Card>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
                <Card>
                    <CardHeader>
                        <CardTitle>Detail Penugasan</CardTitle>
                        <CardDescription>
                            Tentukan siapa yang menilai dan perannya.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-5">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">
                                Tipe Penilai
                            </label>
                            <Select
                                value={type}
                                onValueChange={(value) => {
                                    setType(value);
                                    refreshSavedCount(evaluator, value);
                                }}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Pilih tipe penilai" />
                                </SelectTrigger>
                                <SelectContent>
                                    {types.map((item) => (
                                        <SelectItem
                                            key={item.kode_bobot}
                                            value={item.kode_bobot}
                                        >
                                            {item.nama_bobot}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium">
                                Evaluator
                            </label>
                            <Button
                                type="button"
                                variant="outline"
                                className="h-auto min-h-10 w-full justify-between py-2 font-normal whitespace-normal"
                                onClick={() => setEvaluatorDialog(true)}
                            >
                                <div className="flex min-w-0 flex-1 flex-col items-start text-left">
                                    {selectedEvaluator ? (
                                        <>
                                            <span className="font-medium wrap-break-word">
                                                {selectedEvaluator.name}
                                            </span>
                                            <span className="text-sm wrap-break-word text-muted-foreground">
                                                {selectedEvaluator.biro
                                                    ?.nama_biro ?? ''}
                                            </span>
                                        </>
                                    ) : (
                                        <span>Pilih evaluator</span>
                                    )}
                                </div>

                                <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
                            </Button>
                        </div>

                        {evaluator && type && savedAssignment?.count != 0 && (
                            <Card className="border-indigo-200 bg-gradient-to-br from-indigo-50 to-violet-50 pb-3 shadow-sm">
                                <CardContent className="px-4">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="text-sm font-semibold text-indigo-950">
                                            Penugasan tersimpan
                                        </div>
                                        <UsersRound className="h-10 w-10 text-indigo-600" />
                                    </div>
                                    <div className="flex items-end gap-2">
                                        <span className="text-5xl font-bold text-indigo-950">
                                            {savedAssignment?.count}
                                        </span>
                                        <span className="pb-1 text-sm text-indigo-800">
                                            OS ditugaskan
                                        </span>
                                    </div>

                                    <a
                                        className="mt-1 flex justify-end text-sm font-semibold text-indigo-700 underline-offset-4 hover:underline"
                                        href={`${collectiveAssigned.url()}/?siklus_uuid=${encodeURIComponent(adminSelectedSiklusUuid ?? '')}&evaluator_uuid=${encodeURIComponent(evaluator)}&tipe_penilai=${encodeURIComponent(type)}`}
                                    >
                                        Lihat daftar outsourcing →
                                    </a>
                                </CardContent>
                            </Card>
                        )}
                        <div className="rounded-lg bg-muted/60 p-4">
                            <div className="flex items-center gap-2 font-medium">
                                <UsersRound className="h-4 w-4" />
                                {selected.length} outsourcing dipilih
                            </div>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Penugasan akan dibuat atau diperbarui untuk
                                siklus terpilih.
                            </p>
                        </div>
                        <Button
                            className="w-full"
                            disabled={
                                !evaluator ||
                                !type ||
                                selected.length === 0 ||
                                busy
                            }
                            onClick={submit}
                        >
                            <Check className="mr-2 h-4 w-4" />
                            Simpan{' '}
                            {selected.length > 0
                                ? `${selected.length} Penugasan`
                                : 'Penugasan'}
                        </Button>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <CardTitle>Pilih Outsourcing</CardTitle>
                                <CardDescription>
                                    Centang satu atau beberapa pegawai yang akan
                                    dinilai.
                                </CardDescription>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 pt-3">
                                <label className="text-sm font-medium">
                                    Filter Jabatan
                                </label>
                                <Select
                                    value={jabatan || 'all'}
                                    onValueChange={(value) =>
                                        changeJabatan(
                                            value === 'all' ? '' : value,
                                        )
                                    }
                                >
                                    <SelectTrigger className="w-full sm:w-72">
                                        <SelectValue placeholder="Pilih jabatan" />
                                    </SelectTrigger>
                                    <SelectContent
                                        position="popper"
                                        side="bottom"
                                        align="center"
                                    >
                                        <SelectItem value="all">
                                            Semua Jabatan
                                        </SelectItem>
                                        {jabatans.map((item) => (
                                            <SelectItem
                                                key={item.id}
                                                value={String(item.id)}
                                            >
                                                {item.nama_jabatan}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                    setSelected(
                                        selected.length === outsourcing.length
                                            ? []
                                            : outsourcing.map((os) => os.uuid),
                                    )
                                }
                            >
                                {selected.length === outsourcing.length
                                    ? 'Batal pilih semua'
                                    : 'Pilih semua'}
                            </Button>
                        </div>
                        <div className="relative pt-3">
                            <Search className="absolute top-6 left-3 h-4 w-4 text-muted-foreground" />
                            <Input
                                className="pl-9"
                                placeholder="Cari nama, unit kerja, jabatan..."
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                            />
                        </div>
                    </CardHeader>

                    <CardContent>
                        <div className="max-h-[560px] space-y-2 overflow-y-auto pr-1">
                            {visible.map((os) => (
                                <label
                                    key={os.uuid}
                                    className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50 ${selected.includes(os.uuid) ? 'border-primary bg-primary/5' : ''}`}
                                >
                                    <input
                                        type="checkbox"
                                        className="h-4 w-4 accent-primary"
                                        checked={selected.includes(os.uuid)}
                                        onChange={() => toggle(os.uuid)}
                                    />

                                    <div className="flex min-w-0 flex-1 items-center gap-2">
                                        <div className="min-w-0 flex-1">
                                            <div className="truncate text-sm font-medium">
                                                {os.name}
                                            </div>
                                            <div className="truncate text-xs text-muted-foreground">
                                                {os.biro ||
                                                    'Unit tidak diketahui'}{' '}
                                                · {os.nama_jabatan}
                                            </div>
                                        </div>
                                    </div>
                                    {type &&
                                    os.evaluators?.[
                                        type as keyof typeof os.evaluators
                                    ]?.name ? (
                                        <span
                                            className="max-w-52 shrink-0 truncate rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700"
                                            title={`Evaluator ${os.evaluators[type as keyof typeof os.evaluators].name}`}
                                        >
                                            {
                                                os.evaluators[
                                                    type as keyof typeof os.evaluators
                                                ].name
                                            }
                                        </span>
                                    ) : type ? (
                                        <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
                                            Belum ditugaskan
                                        </span>
                                    ) : null}
                                    {selected.includes(os.uuid) && (
                                        <Check className="h-4 w-4 text-primary" />
                                    )}
                                </label>
                            ))}
                            {visible.length === 0 && (
                                <div className="py-10 text-center text-sm text-muted-foreground">
                                    Tidak ada outsourcing yang cocok.
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {evaluatorDialog && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget)
                            setEvaluatorDialog(false);
                    }}
                >
                    <Card className="flex max-h-[80vh] w-full max-w-xl flex-col shadow-2xl">
                        <CardHeader>
                            <CardTitle>Pilih Evaluator</CardTitle>
                            <CardDescription>
                                Cari berdasarkan nama, jabatan, atau unit kerja.
                            </CardDescription>
                            <div className="relative pt-2">
                                <Search className="absolute top-5 left-3 h-4 w-4 text-muted-foreground" />
                                <Input
                                    autoFocus
                                    className="pl-9"
                                    placeholder="Ketik nama evaluator..."
                                    value={evaluatorSearch}
                                    onChange={(event) =>
                                        setEvaluatorSearch(event.target.value)
                                    }
                                />
                            </div>
                        </CardHeader>
                        <CardContent className="overflow-y-auto">
                            {matchingEvaluators.map((item) => (
                                <button
                                    type="button"
                                    key={item.uuid}
                                    className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left hover:bg-muted"
                                    onClick={() => {
                                        setEvaluator(item.uuid);
                                        refreshSavedCount(item.uuid, type);
                                        setEvaluatorDialog(false);
                                        setEvaluatorSearch('');
                                    }}
                                >
                                    <span>
                                        <span className="block font-medium">
                                            {item.name}
                                        </span>
                                        <span className="text-sm text-muted-foreground">
                                            {item.jabatan ?? ''} ·{' '}
                                            {item.biro?.nama_biro ?? ''}
                                        </span>
                                    </span>
                                    {item.uuid === evaluator && (
                                        <Check className="h-4 w-4 text-primary" />
                                    )}
                                </button>
                            ))}
                            {matchingEvaluators.length === 0 && (
                                <p className="py-8 text-center text-sm text-muted-foreground">
                                    Evaluator tidak ditemukan.
                                </p>
                            )}
                        </CardContent>
                    </Card>
                </div>
            )}
        </div>
    );
}

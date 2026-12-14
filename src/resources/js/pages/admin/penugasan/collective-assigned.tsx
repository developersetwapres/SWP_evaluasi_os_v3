import { Link } from '@inertiajs/react';
import { ArrowLeft, ClipboardList, UsersRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

type Props = {
    evaluator: { name: string; jabatan: string | null; unit: string | null };
    type: string;
    outsourcing: {
        uuid: string | null;
        name: string | null;
        jabatan: string | null;
        unit: string | null;
        status: string | null;
    }[];
};

export default function CollectiveAssigned({
    evaluator,
    type,
    outsourcing,
}: Props) {
    const label =
        type === 'atasan'
            ? 'Atasan'
            : type === 'penerima_layanan1'
              ? 'Penerima Layanan 1'
              : 'Penerima Layanan 2';

    return (
        <div className="space-y-6">
            <Button asChild variant="ghost" className="-ml-3">
                <Link href="/dashboard/penugasan-peer-kolektif">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Kembali ke penugasan kolektif
                </Link>
            </Button>
            <Card className="overflow-hidden border-0 bg-gradient-to-br from-indigo-600 to-violet-700 text-white shadow-lg">
                <CardHeader>
                    <div className="flex items-start justify-between">
                        <CardTitle className="mt-2 text-2xl">
                            {evaluator.name}
                            <p className="mt-1 text-sm text-indigo-100">
                                {evaluator.jabatan ?? 'Jabatan tidak diketahui'}{' '}
                                · {evaluator.unit ?? 'Unit tidak diketahui'}
                            </p>
                        </CardTitle>
                        <UsersRound className="h-8 w-8 text-indigo-100" />
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="text-3xl font-bold">
                            {outsourcing.length}
                        </div>
                        <div className="text-sm text-indigo-100">
                            OS ditugaskan sebagai {label}
                        </div>
                    </div>
                </CardContent>
            </Card>
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <ClipboardList className="h-5 w-5 text-indigo-600" />
                        Outsourcing yang dinilai
                    </CardTitle>
                    <CardDescription>
                        Daftar OS aktif pada penugasan evaluator ini.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[600px] text-sm">
                            <thead>
                                <tr className="border-b bg-muted/50 text-left">
                                    <th className="px-4 py-3 font-semibold">
                                        No
                                    </th>
                                    <th className="px-4 py-3 font-semibold">
                                        Nama OS
                                    </th>
                                    <th className="px-4 py-3 font-semibold">
                                        Jabatan &amp; Unit Kerja
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {outsourcing.map((os, index) => (
                                    <tr
                                        key={os.uuid ?? index}
                                        className="border-b last:border-0 hover:bg-muted/30"
                                    >
                                        <td className="px-4 py-3 text-muted-foreground">
                                            {index + 1}
                                        </td>
                                        <td className="px-4 py-3 font-medium">
                                            {os.name ?? '—'}
                                        </td>
                                        <td className="px-4 py-3 text-muted-foreground">
                                            {os.jabatan ??
                                                'Jabatan tidak diketahui'}{' '}
                                            ·{' '}
                                            {os.unit ?? 'Unit tidak diketahui'}
                                        </td>
                                    </tr>
                                ))}
                                {outsourcing.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={3}
                                            className="px-4 py-12 text-center text-muted-foreground"
                                        >
                                            Belum ada OS yang ditugaskan untuk
                                            evaluator dan tipe ini.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

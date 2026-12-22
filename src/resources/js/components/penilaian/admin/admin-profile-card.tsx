import { Link, router, usePage } from '@inertiajs/react';
import { CalendarDays, Loader2, User } from 'lucide-react';
import { useState } from 'react';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { home } from '@/routes/administrator';

export function AdminProfileCard() {
    const { auth, adminSikluses, adminSelectedSiklusUuid } = usePage().props;
    const user = auth.user;
    const [isSwitchingSiklus, setIsSwitchingSiklus] = useState(false);

    const handleSiklusChange = (siklusUuid: string) => {
        const currentUrl = new URL(window.location.href);
        currentUrl.searchParams.set('siklus_uuid', siklusUuid);
        currentUrl.searchParams.delete('siklus_id');

        router.visit(`${currentUrl.pathname}${currentUrl.search}`, {
            preserveScroll: true,
            onStart: () => setIsSwitchingSiklus(true),
            onFinish: () => setIsSwitchingSiklus(false),
        });
    };

    return (
        <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white">
            <CardHeader>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center space-x-4">
                        <div className="rounded-full bg-white/20 p-3">
                            <User className="h-8 w-8 text-white" />
                        </div>
                        <div>
                            <CardTitle className="text-2xl text-white">
                                {user.userable?.name}
                            </CardTitle>
                            <CardDescription className="text-blue-100">
                                {user.userable?.nip}
                            </CardDescription>
                        </div>
                    </div>

                    <div className="w-full sm:w-auto sm:min-w-[280px]">
                        <div className="mb-2 flex items-center justify-between">
                            <div className="flex items-center gap-2 text-blue-100">
                                <CalendarDays className="h-4 w-4 shrink-0" />

                                <div className="flex flex-col">
                                    <span className="text-xs font-medium">
                                        Riwayat Siklus
                                    </span>

                                    <p className="text-[11px] leading-relaxed text-blue-100">
                                        {isSwitchingSiklus
                                            ? 'Sedang memuat data siklus...'
                                            : 'Pilih untuk melihat data evaluasi siklus berlalu.'}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <Select
                            value={adminSelectedSiklusUuid}
                            onValueChange={handleSiklusChange}
                            disabled={
                                adminSikluses.length === 0 || isSwitchingSiklus
                            }
                        >
                            <SelectTrigger className="h-auto border-white/30 bg-white/70 px-3 py-2.5 text-gray-700 shadow-none transition-all hover:bg-white/80 focus:ring-white/40 [&>svg]:text-gray-800">
                                <div className="flex min-w-0 flex-1 items-center gap-3 text-left">
                                    <div className="min-w-0 flex-1">
                                        <SelectValue placeholder="Pilih siklus evaluasi" />
                                    </div>
                                </div>
                            </SelectTrigger>

                            <SelectContent>
                                {adminSikluses.map((siklus) => (
                                    <SelectItem
                                        key={siklus.uuid}
                                        value={siklus.uuid}
                                    >
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm">
                                                {siklus.title}
                                            </span>
                                            {siklus.is_active && (
                                                <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-700">
                                                    Aktif
                                                </span>
                                            )}
                                        </div>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <div className="grid gap-4 text-sm md:grid-cols-2">
                    <div className="space-y-2">
                        <div className="flex items-center space-x-2">
                            <span className="font-medium">Email:</span>
                            <span>{user?.email ?? user?.nip_sso}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                            <span className="font-medium">Role:</span>

                            {(user.role ?? []).map((r: string, i: number) => {
                                const role = r.toLowerCase();

                                const href =
                                    role === 'administrator'
                                        ? home()
                                        : role === 'operator'
                                          ? '/dashboard'
                                          : '/';

                                const label =
                                    role.charAt(0).toUpperCase() +
                                    role.slice(1);

                                return (
                                    <Link
                                        key={i}
                                        href={href}
                                        className="underline"
                                    >
                                        {label}
                                        {i < (user.role?.length ?? 0) - 1 &&
                                            ', '}
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                    <div className="space-y-2">
                        <div className="flex items-center space-x-2">
                            <span className="font-medium">Unit Kerja: </span>
                            <span>{user.userable?.biro?.nama_biro}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                            <span className="font-medium">Jabatan: </span>
                            <span>
                                {typeof user.userable?.jabatan === 'string'
                                    ? user.userable.jabatan
                                    : user.userable?.jabatan?.nama_jabatan}
                            </span>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

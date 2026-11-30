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
    const { auth, adminSikluses, adminSelectedSiklusId } = usePage().props;
    const user = auth.user;
    const [isSwitchingSiklus, setIsSwitchingSiklus] = useState(false);

    const handleSiklusChange = (siklusId: string) => {
        const currentUrl = new URL(window.location.href);
        currentUrl.searchParams.set('siklus_id', siklusId);

        console.log(`${currentUrl.pathname}${currentUrl.search}`);

        router.visit(`${currentUrl.pathname}${currentUrl.search}`, {
            preserveScroll: true,
            onStart: () => setIsSwitchingSiklus(true),
            onFinish: () => setIsSwitchingSiklus(false),
        });
    };

    return (
        <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white">
            <CardHeader>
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
                <div className="mt-5 flex flex-col gap-2 border-t border-white/20 pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2 text-sm font-medium">
                        <CalendarDays className="h-4 w-4" />
                        Siklus Penilaian
                    </div>
                    <div className="flex items-center gap-2 sm:w-80">
                        <Select
                            value={adminSelectedSiklusId}
                            onValueChange={handleSiklusChange}
                            disabled={
                                adminSikluses.length === 0 || isSwitchingSiklus
                            }
                        >
                            <SelectTrigger className="border-white/30 bg-white/15 text-white focus:ring-white/40 [&>svg]:text-white">
                                <SelectValue placeholder="Pilih siklus" />
                            </SelectTrigger>
                            <SelectContent>
                                {adminSikluses.map((siklus) => (
                                    <SelectItem
                                        key={siklus.id}
                                        value={String(siklus.id)}
                                    >
                                        {siklus.title}
                                        {siklus.is_active
                                            ? ' (Aktif)'
                                            : ' (Riwayat)'}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {isSwitchingSiklus && (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        )}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

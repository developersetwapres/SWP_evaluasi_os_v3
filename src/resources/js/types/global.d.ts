import type { Auth } from '@/types/auth';

declare module 'react' {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    interface InputHTMLAttributes<T> {
        passwordrules?: string;
    }
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            auth: Auth;
            adminSikluses: Array<{
                id: number;
                title: string;
                is_active: boolean;
            }>;
            adminSelectedSiklusId: string;
            sidebarOpen: boolean;
            flash: {
                pathTemp: string | null;
                success: string | null;
                error: string | null;
            };
        };
    }
}

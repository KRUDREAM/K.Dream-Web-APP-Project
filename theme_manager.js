// theme_manager.js - ระบบควบคุมธีมเทศกาลทั่วทั้งแพลตฟอร์ม (Realtime Sync)
(function () {
    const SUPABASE_URL = 'https://fvsofdlmpnoeeqcpioeu.supabase.co';
    const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ2c29mZGxtcG5vZWVxY3Bpb2V1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE4NjMwMjEsImV4cCI6MjEwNzQzOTAyMX0.U5nHS_fNHFlgR2rTSu0TrXVn_iIrEkvouHHD0zD4zaw';
    const THEME_CACHE_KEY = 'krudream_global_theme';

    // 1. ฉีด CSS สำหรับธีม Christmas & New Year
    const styleEl = document.createElement('style');
    styleEl.id = 'global-festive-theme-styles';
    styleEl.textContent = `
        /* เอฟเฟกต์หิมะตกเบาๆ ไม่บังการคลิก */
        #festive-snow-container {
            position: fixed;
            inset: 0;
            pointer-events: none;
            z-index: 9999;
            overflow: hidden;
        }
        .snowflake {
            position: absolute;
            top: -20px;
            color: #ffffff;
            text-shadow: 0 0 6px rgba(186, 230, 253, 0.9), 0 0 2px rgba(15, 23, 42, 0.3);
            user-select: none;
            animation: snowfall linear infinite;
        }
        @keyframes snowfall {
            0% { transform: translateY(-20px) translateX(0px) rotate(0deg); opacity: 0.9; }
            50% { transform: translateY(50vh) translateX(18px) rotate(180deg); opacity: 0.85; }
            100% { transform: translateY(105vh) translateX(-12px) rotate(360deg); opacity: 0.2; }
        }

        /* การปรับโทนสีเมื่อเปิดใช้งาน theme-christmas */
        html.theme-christmas body {
            background-image: radial-gradient(circle at top right, rgba(220, 38, 38, 0.06), transparent 40%),
                              radial-gradient(circle at bottom left, rgba(5, 150, 105, 0.06), transparent 40%);
        }
        html.theme-christmas .glass-nav {
            border-bottom: 2px solid rgba(220, 38, 38, 0.35) !important;
            box-shadow: 0 8px 25px -5px rgba(185, 28, 28, 0.12) !important;
        }
        html.theme-christmas .festive-banner-bg {
            background: linear-gradient(125deg, #991b1b 0%, #b91c1c 42%, #065f46 100%) !important;
            border: 1px solid rgba(253, 224, 71, 0.45) !important;
            box-shadow: 0 18px 40px -10px rgba(185, 28, 28, 0.35) !important;
        }
        html.theme-christmas .hitech-card {
            border-color: rgba(248, 113, 113, 0.35) !important;
        }
        html.dark.theme-christmas .hitech-card {
            border-color: rgba(239, 68, 68, 0.3) !important;
        }
        html.theme-christmas .exam-card-hover:hover {
            border-color: #dc2626 !important;
            box-shadow: 0 15px 35px -10px rgba(220, 38, 38, 0.25) !important;
        }
        html.theme-christmas .festive-accent-badge {
            background: linear-gradient(90deg, #dc2626, #d97706) !important;
            color: #ffffff !important;
        }
        html.theme-christmas .festive-cat-header {
            background: linear-gradient(90deg, rgba(254, 226, 226, 0.75), rgba(209, 250, 229, 0.55)) !important;
            border-bottom-color: rgba(248, 113, 113, 0.3) !important;
        }
        html.dark.theme-christmas .festive-cat-header {
            background: linear-gradient(90deg, rgba(127, 29, 29, 0.45), rgba(6, 78, 59, 0.35)) !important;
        }
        html.theme-christmas .festive-primary-btn {
            background: linear-gradient(135deg, #dc2626 0%, #b91c1c 50%, #059669 100%) !important;
            box-shadow: 0 8px 20px -4px rgba(220, 38, 38, 0.4) !important;
        }
        html.theme-christmas .festive-only {
            display: inline-flex !important;
        }
        html:not(.theme-christmas) .festive-only {
            display: none !important;
        }
    `;
    document.head.appendChild(styleEl);

    function createSnowflakes() {
        if (document.getElementById('festive-snow-container')) return;
        const container = document.createElement('div');
        container.id = 'festive-snow-container';
        const symbols = ['❄', '❅', '❆', '✨'];
        const flakeCount = window.innerWidth < 640 ? 18 : 32;

        for (let i = 0; i < flakeCount; i++) {
            const flake = document.createElement('div');
            flake.className = 'snowflake';
            flake.textContent = symbols[i % symbols.length];
            flake.style.left = `${Math.random() * 100}vw`;
            flake.style.fontSize = `${Math.random() * 10 + 10}px`;
            flake.style.animationDuration = `${Math.random() * 7 + 7}s`;
            flake.style.animationDelay = `${Math.random() * 6}s`;
            container.appendChild(flake);
        }
        document.body.appendChild(container);
    }

    function removeSnowflakes() {
        const container = document.getElementById('festive-snow-container');
        if (container) container.remove();
    }

    function applyGlobalTheme(themeName) {
        const cleanTheme = themeName === 'christmas' ? 'christmas' : 'default';
        localStorage.setItem(THEME_CACHE_KEY, cleanTheme);

        if (cleanTheme === 'christmas') {
            document.documentElement.classList.add('theme-christmas');
            if (document.body) createSnowflakes();
            else window.addEventListener('DOMContentLoaded', createSnowflakes, { once: true });
        } else {
            document.documentElement.classList.remove('theme-christmas');
            removeSnowflakes();
        }

        // แจ้ง Event ให้หน้าเว็บที่ฟังอยู่ทราบ (เช่น หน้า admin_themes.html)
        window.dispatchEvent(new CustomEvent('globalThemeChanged', { detail: { theme: cleanTheme } }));
    }

    // 2. ใช้ค่า Cache ทันทีเพื่อไม่ให้หน้าเว็บกระพริบ
    const cachedTheme = localStorage.getItem(THEME_CACHE_KEY) || 'christmas';
    applyGlobalTheme(cachedTheme);

    // 3. ซิงก์ค่าจริงจาก Supabase และฟัง Realtime
    async function initGlobalThemeSync() {
        if (!window.supabase) return;
        const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

        try {
            const { data } = await client
                .from('system_settings')
                .select('value')
                .eq('key', 'active_theme')
                .maybeSingle();

            if (data && data.value) {
                applyGlobalTheme(data.value);
            }
        } catch (err) {
            console.warn('Theme sync load warning:', err);
        }

        client
            .channel('global-theme-sync-channel')
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'system_settings', filter: 'key=eq.active_theme' },
                (payload) => {
                    const nextTheme = payload.new?.value;
                    if (nextTheme) {
                        applyGlobalTheme(nextTheme);
                        if (window.Swal && !window.location.pathname.includes('admin_themes')) {
                            const label = nextTheme === 'christmas'
                                ? '🎄 เปลี่ยนเป็นธีม Christmas & New Year แล้ว!'
                                : '🌊 กลับสู่ธีมมาตรฐาน (Sky Blue) แล้ว';
                            Swal.mixin({
                                toast: true,
                                position: 'bottom-end',
                                showConfirmButton: false,
                                timer: 3000
                            }).fire({ icon: 'info', title: label });
                        }
                    }
                }
            )
            .subscribe();
    }

    window.GlobalThemeManager = {
        apply: applyGlobalTheme,
        getCurrent: () => localStorage.getItem(THEME_CACHE_KEY) || 'default'
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initGlobalThemeSync);
    } else {
        initGlobalThemeSync();
    }
})();

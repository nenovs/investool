import { useState, useEffect } from 'react';

type Theme = 'dark' | 'light';
type ColorMode = 'red-up' | 'green-up';

export function useTheme() {
    const [theme, setTheme] = useState<Theme>('dark');
    const [colorMode, setColorMode] = useState<ColorMode>('red-up');
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        const savedTheme = localStorage.getItem('investool_theme') as Theme;
        const savedColorMode = localStorage.getItem('investool_color_mode') as ColorMode;

        if (savedTheme) setTheme(savedTheme);
        if (savedColorMode) setColorMode(savedColorMode);
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!mounted) return;

        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('investool_theme', theme);
    }, [theme, mounted]);

    useEffect(() => {
        if (!mounted) return;

        document.documentElement.setAttribute('data-color-mode', colorMode);
        localStorage.setItem('investool_color_mode', colorMode);
    }, [colorMode, mounted]);

    const toggleTheme = () => {
        setTheme(prev => prev === 'dark' ? 'light' : 'dark');
    };

    const toggleColorMode = () => {
        setColorMode(prev => prev === 'red-up' ? 'green-up' : 'red-up');
    };

    return { theme, colorMode, toggleTheme, toggleColorMode, mounted };
}

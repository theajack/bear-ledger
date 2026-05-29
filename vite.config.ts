/*
 * @Author: theajack
 * @Date: 2023-04-04 23:20:27
 * @Description: Coding something
 */
import { defineConfig } from 'vite';
// loadEnv
import vue from '@vitejs/plugin-vue';
import legacy from '@vitejs/plugin-legacy';
import { VitePWA } from 'vite-plugin-pwa';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
    // command,
    // const env = loadEnv(mode, process.cwd(), '');
    // console.log(mode);
    const isDev = mode === 'development';
    return {
        base: '/page/ledger',
        plugins: [
            legacy({
                targets: [ 'defaults', 'not IE 11' ],
            }),
            vue(),
            VitePWA({
                registerType: 'autoUpdate',
                includeAssets: ['vite.svg'],
                manifest: {
                    name: '小熊记账',
                    short_name: '小熊记账',
                    description: '小熊记账',
                    theme_color: '#1a1a2e',
                    background_color: '#1a1a2e',
                    display: 'standalone',
                    orientation: 'portrait',
                    scope: '/page/ledger',
                    start_url: '/page/ledger',
                    icons: [
                        {
                            src: '/page/ledger/logo-192.jpg',
                            sizes: '192x192',
                            type: 'image/svg+xml',
                        },
                        {
                            src: '/page/ledger/logo.jpg',
                            sizes: '512x512',
                            type: 'image/svg+xml',
                        },
                    ],
                },
                workbox: {
                    globPatterns: ['**/*.{js,css,html,svg,woff2}'],
                },
            }),
        ],
        define: {
            __DEV__: mode === 'development',
        },
        server: {
            proxy: {
                '/api-ai': {
                    target: 'http://localhost:3389',
                    rewrite(path) {
                        return path.replace(/^\/api-ai/, '');
                    },
                    changeOrigin: true,
                    secure: true,
                },
            },
        },
    };
});

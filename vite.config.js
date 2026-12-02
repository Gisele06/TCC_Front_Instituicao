import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig(({mode})=>{const env=loadEnv(mode,process.cwd(),'');return {plugins:[react()],server:{port:5173,strictPort:true,proxy:{'/api-auth':{target:env.AUTH_PROXY_TARGET||'http://localhost:8080',changeOrigin:true,rewrite:p=>p.replace(/^\/api-auth/,'')},'/api-instituicao':{target:env.INSTITUICAO_PROXY_TARGET||'http://localhost:8082',changeOrigin:true,rewrite:p=>p.replace(/^\/api-instituicao/,'')}}}}});

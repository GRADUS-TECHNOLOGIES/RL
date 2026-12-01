import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react-swc'

// The approved audit exception applies only while these modules are absent
// from every distributed chunk. Fail the build if that ever changes.
function rejectUnusedFirebaseModules() {
  return { name: 'reject-unused-firestore-and-grpc', generateBundle(_options, bundle) {
    for (const chunk of Object.values(bundle)) {
      if (chunk.type !== 'chunk') continue;
      for (const id of Object.keys(chunk.modules)) {
        const normalized = id.replaceAll('\\', '/');
        if (/\/node_modules\/(?:@firebase\/firestore(?:-compat)?|@grpc\/grpc-js)\//.test(normalized)) {
          throw new Error('Firestore or grpc-js was included in a distributed frontend chunk');
        }
      }
    }
  } };
}

// https://vite.dev/config/
export default defineConfig({
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        secure: false,
      },
    },
  },
  plugins: [react(), tailwindcss(), rejectUnusedFirebaseModules()],
});

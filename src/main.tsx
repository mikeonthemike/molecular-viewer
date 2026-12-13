import { render } from '@solidjs/web';
import { App } from './App';
import { AppStoreContext, createAppStore } from './store';
import './index.css';

render(
  () => (
    <AppStoreContext value={createAppStore()}>
      <App />
    </AppStoreContext>
  ),
  document.getElementById('root')!,
);

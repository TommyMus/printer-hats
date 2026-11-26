// The bundle's entry. The app calls what it default exports with the host
// object, once per person who signs in.
import { defineModule } from '@prusa/connect-ui/slots';

import { lockerOf } from './data/locker.svelte';
import DeviceCard from './device-card.svelte';
import DeviceHeader from './device-header.svelte';
import DeviceRow from './device-row.svelte';
import { holdHost } from './host';
import Page from './page.svelte';
import ParadeCard from './parade-card.svelte';
import './styles.css';

export default defineModule((host) => {
  holdHost(host);
  // Start reading the locker and the prints now, so the first screen that
  // draws a hat has it.
  lockerOf(host);

  // Every registration is held to `contributes` in module.yaml.
  host.register.page('hats', Page);
  host.register.deviceHeader('hat', DeviceHeader);
  host.register.deviceRow('hat', DeviceRow);
  host.register.deviceCard('hat', DeviceCard);
  host.register.card('hat-parade', ParadeCard);

  // "Change hat" opens the locker with this printer picked. The app's router
  // reads the address on popstate only (server-slicing does the same).
  host.register.deviceAction('change-hat', (deviceId) => {
    const href = `${host.pageHref('hats')}?printer=${encodeURIComponent(deviceId)}`;
    window.history.pushState(null, '', href);
    window.dispatchEvent(new PopStateEvent('popstate'));
    return Promise.resolve();
  });
});

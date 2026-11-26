<script lang="ts">
  // Runs the module's setup from inside a component, as the app does: the
  // app imports and starts a bundle while its page is being drawn.
  import type { ModuleHost } from '@prusa/connect-ui/slots';
  import { onMount } from 'svelte';

  import setup from '../index';

  interface Props {
    host: ModuleHost;
  }

  let { host }: Props = $props();

  onMount(() => {
    void setup(host);
  });
</script>

<p>Printer Hats</p>

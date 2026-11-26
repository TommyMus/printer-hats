<script lang="ts">
  // The app's module-page wrapper: the page inside an error boundary, as
  // packages/svelte/src/slots/module-page draws it.
  import type { Component } from 'svelte';

  interface Props {
    page: Component;
    onerror: (error: unknown) => void;
  }

  let { page, onerror }: Props = $props();
</script>

<svelte:boundary {onerror}>
  {@const Page = page}
  <div data-slot="page"><Page /></div>
  {#snippet failed()}
    <p>This page stopped working.</p>
  {/snippet}
</svelte:boundary>

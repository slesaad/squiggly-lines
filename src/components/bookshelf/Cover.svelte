<script lang="ts">
  import type { Book } from '../../data/books';

  let { book }: { book: Book } = $props();
  // The cover that failed to load, if any; a drawn one takes its place.
  let failed: string | undefined = $state();
</script>

{#if book.cover && book.cover !== failed}
  <img src={book.cover} alt="" draggable="false" referrerpolicy="no-referrer" onerror={() => (failed = book.cover)} />
{:else}
  <span class="drawn" style:background="var(--{book.hue})">
    <span class="title">{book.title}</span>
    <span>{book.author}</span>
  </span>
{/if}

<style>
  img,
  .drawn {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: inherit;
  }
  .drawn {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 8px;
    padding: 16% 10%;
    font-size: 15px;
    line-height: 1.15;
    text-align: center;
    color: var(--ink);
  }
  .title {
    font-size: 1.5em;
  }
</style>

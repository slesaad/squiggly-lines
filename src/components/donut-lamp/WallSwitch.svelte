<script lang="ts">
  interface Props {
    on: boolean;
    onflip: () => void;
    onfocus: () => void;
  }

  let { on, onflip, onfocus }: Props = $props();
</script>

<button class="switch" data-switch aria-pressed={on} onclick={onflip} {onfocus}>
  <span class="plate" aria-hidden="true">
    <span class="screw top"></span>
    <span class="screw bottom"></span>
    <span class="slot"><span class="lever"></span></span>
  </span>
  <span>{on ? 'tada!' : 'turn it on'}</span>
</button>

<style>
  .switch {
    --width: 66px;

    display: grid;
    justify-items: center;
    gap: 12px;
    padding: 8px;
    font-size: 22px;
    white-space: nowrap;
    color: #f3e9dc;
    background: none;
    border: 0;
    border-radius: 12px;
  }

  .plate {
    position: relative;
    width: var(--width);
    aspect-ratio: 70 / 114;
    border-radius: 7px;
    background: linear-gradient(155deg, #8b867c, #67635b 60%, #55514a);
    box-shadow:
      inset 0 1px 1px rgba(255, 255, 255, 0.35),
      inset 0 -2px 3px rgba(0, 0, 0, 0.35),
      0 5px 14px rgba(0, 0, 0, 0.6);
  }

  /* The plate catching the lamp's light. */
  .plate::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: linear-gradient(100deg, #ffd7a3, #e9ad70 55%, #b97d48);
    box-shadow:
      inset 0 1px 1px rgba(255, 255, 255, 0.7),
      inset 0 -2px 3px rgba(80, 30, 0, 0.35);
    opacity: 0;
    transition: opacity 0.25s;
  }

  [aria-pressed='true'] .plate::after {
    opacity: 1;
  }

  .screw {
    position: absolute;
    left: 50%;
    z-index: 1;
    width: 10%;
    aspect-ratio: 1;
    border-radius: 50%;
    background:
      linear-gradient(90deg, transparent 43%, rgba(0, 0, 0, 0.6) 43% 57%, transparent 57%),
      radial-gradient(circle at 35% 30%, #cfcac0, #7d786f);
    box-shadow: 0 1px 1px rgba(0, 0, 0, 0.4);
  }

  .top {
    top: 17%;
    transform: translateX(-50%) rotate(12deg);
  }

  .bottom {
    bottom: 17%;
    transform: translateX(-50%) rotate(-38deg);
  }

  .slot {
    position: absolute;
    left: 50%;
    top: 50%;
    z-index: 1;
    width: 17%;
    height: 25%;
    border-radius: 3px;
    background: #17140f;
    box-shadow:
      inset 0 2px 4px #000,
      0 0 0 2px rgba(0, 0, 0, 0.14);
    transform: translate(-50%, -50%);
  }

  .lever {
    position: absolute;
    left: 12%;
    right: 12%;
    top: 42%;
    height: 78%;
    border-radius: 3px 3px 5px 5px;
    background: linear-gradient(#69655d, #a8a297 72%, #d0cabd 74%, #8e897e);
    box-shadow: 0 7px 7px rgba(0, 0, 0, 0.5);
    transition:
      top 0.09s ease-in,
      background 0.2s;
  }

  [aria-pressed='true'] .lever {
    top: -20%;
    border-radius: 5px 5px 3px 3px;
    background: linear-gradient(#ffe9c9, #fff3df 24%, #eebd85 27%, #a9713f);
    box-shadow: 0 2px 3px rgba(60, 25, 0, 0.5);
  }

  @media (max-width: 799px) and (orientation: portrait) {
    .switch {
      --width: 70px;

      gap: 6px;
      text-shadow: 0 1px 4px #000;
    }
  }
  /* Phones on their side. */
  @media (max-height: 520px) and (orientation: landscape) {
    .switch {
      --width: 54px;

      gap: 6px;
      font-size: 18px;
    }
  }
</style>

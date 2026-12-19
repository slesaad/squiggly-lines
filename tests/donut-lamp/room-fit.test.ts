import assert from 'node:assert/strict';
import test from 'node:test';
import { fitRoom } from '../../src/components/donut-lamp/room-fit.ts';

function near(actual: number, expected: number, label: string, tolerance = 0.1) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual} is not ${expected}`);
}

const cases = [
  { size: [1300, 760], scale: 0.9286, x: 0, y: -113.6, lamp: [793.9, 357.2, 44.1] },
  { size: [390, 800], scale: 0.7619, x: -456.4, y: 0, lamp: [195, 386.3, 36.2] },
  { size: [1920, 1080], scale: 1.3714, x: 0, y: -187.7, lamp: [1172.6, 507.6, 65.1] },
];

for (const { size, scale, x, y, lamp } of cases) {
  test(`room and lamp position at ${size.join('x')}`, () => {
    const fit = fitRoom(size[0], size[1]);
    near(fit.scale, scale, 'scale', 0.001);
    near(fit.x, x, 'x');
    near(fit.y, y, 'y');
    near(fit.lamp.x, lamp[0], 'lamp x');
    near(fit.lamp.y, lamp[1], 'lamp y');
    near(fit.lamp.r, lamp[2], 'lamp r');
  });
}

test('phones place the switch themselves, wider screens hang it on the wall', () => {
  assert.equal(fitRoom(390, 800).wallSwitch, null);
  const { wallSwitch } = fitRoom(1300, 760);
  assert.ok(wallSwitch);
  near(wallSwitch.left, 1026.1, 'left');
  near(wallSwitch.top, 257.9, 'top');
});

test('the room covers any screen', () => {
  for (const [w, h] of [[320, 568], [844, 390], [2560, 1080]]) {
    const { scale, x, y } = fitRoom(w, h);
    assert.ok(x <= 0.01 && y <= 0.01, `${w}x${h} start`);
    assert.ok(x + 1400 * scale >= w - 0.01, `${w}x${h} width`);
    assert.ok(y + 1050 * scale >= h - 0.01, `${w}x${h} height`);
  }
});

test('a phone on its side keeps the switch on the wall, clear of the lamp', () => {
  const { lamp, wallSwitch } = fitRoom(667, 375);
  assert.ok(wallSwitch);
  assert.ok(wallSwitch.left - 50 > lamp.x + lamp.r);
  assert.ok(wallSwitch.left + 50 < 667);
  assert.ok(wallSwitch.top > 0 && wallSwitch.top + 170 < 375);
});

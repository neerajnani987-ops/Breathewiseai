import { describe, it, expect } from 'vitest';

describe('Client Vitest Test Environment', () => {
  it('initializes jsdom environment properly', () => {
    expect(window).toBeDefined();
    expect(document).toBeDefined();
    const div = document.createElement('div');
    div.textContent = 'BreatheWise AI';
    document.body.appendChild(div);
    expect(document.body.textContent).toContain('BreatheWise AI');
  });
});

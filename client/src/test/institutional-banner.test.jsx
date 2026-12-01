// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import InstitutionalBanner from '../components/InstitutionalBanner';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

test('la imagen y Ver más abren el enlace configurado en otra pestaña', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok:true, json:async()=>({ banners:[{
    title:'Banner institucional', mediaType:'image', mediaUrl:'https://example.test/banner.png',
    linkUrl:'https://example.test/destino', linkLabel:'Ver más',
  }] }) }));
  render(<InstitutionalBanner />);
  const image=await screen.findByRole('img',{name:'Banner institucional'});
  const imageLink=image.closest('a');
  const textLink=screen.getByRole('link',{name:/Ver más/});
  for (const link of [imageLink,textLink]) {
    expect(link.getAttribute('href')).toBe('https://example.test/destino');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toContain('noopener');
  }
});

test('el banner de video conserva su reproducción y enlace de texto', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok:true, json:async()=>({ banners:[{
    title:'Banner de video', mediaType:'video', mediaUrl:'https://example.test/video.mp4',
    linkUrl:'https://example.test/destino',
  }] }) }));
  const {container}=render(<InstitutionalBanner />);
  await screen.findByText('Banner de video');
  expect(container.querySelector('video')).toBeTruthy();
  expect(container.querySelector('video').closest('a')).toBeNull();
  expect(screen.getByRole('link',{name:/Ver más/}).getAttribute('href')).toBe('https://example.test/destino');
});

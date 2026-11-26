/**
 * Apps that also have a website, or come in more than one version.
 * Locking any package of a family locks all of them, plus the websites.
 */
const FAMILIES = [
  {
    packages: ['com.facebook.katana', 'com.facebook.lite'],
    domains: ['facebook.com', 'fb.com', 'fb.watch'],
    lockedByDefault: true,
  },
  {
    packages: ['com.facebook.orca', 'com.facebook.mlite'],
    domains: ['messenger.com', 'm.me'],
    lockedByDefault: true,
  },
  {
    packages: ['com.instagram.android', 'com.instagram.lite'],
    domains: ['instagram.com'],
    lockedByDefault: true,
  },
  {
    packages: ['com.google.android.youtube'],
    domains: ['youtube.com', 'youtu.be'],
    lockedByDefault: false,
  },
  {
    packages: ['com.zhiliaoapp.musically', 'com.zhiliaoapp.musically.go', 'com.ss.android.ugc.trill'],
    domains: ['tiktok.com'],
    lockedByDefault: false,
  },
];

export const DEFAULT_PACKAGES = FAMILIES.filter((family) => family.lockedByDefault).flatMap(
  (family) => family.packages,
);

export function lockTargets(selected: string[]) {
  const families = FAMILIES.filter((family) => family.packages.some((name) => selected.includes(name)));
  return {
    packages: [...new Set([...selected, ...families.flatMap((family) => family.packages)])],
    domains: families.flatMap((family) => family.domains),
  };
}

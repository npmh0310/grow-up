software — Grow Up personal goals application.
Pinned system: forest green, Be Vietnam Pro, compact type and five-action dock. User correction: reusable minimalist illustration roles throughout the project, not topic-specific photos/renders.

## Active set

Six transparent monochromatic paper-style illustrations generated with built-in image_gen: energy, daily, short, year, life, empty. Sources and exact prompts: output/imagegen/shared/. Public assets: public/art/shared/{name}-v1.webp. Combined public size77272bytes. The shoe/book set is retired from public assets, with original generations retained for history.

## Reuse

Illustration component: src/components/ui/Illustration.tsx, exported through UI index. Name is typed to the six semantic roles; size96 default, optional className/eager. Never derive artwork from goalId. PageHeader supports an illustration role. EmptyState defaults to the shared empty illustration and no outer card border. Home uses energy/short/daily/year by region. Today/Year/Life use matching page-header roles; annual-goal rows have no images. All six are shown in /preview/components, without card containers.

## Verification

Build, lint,37 existing tests pass. The priority-selection test additionally confirms that switching from running to reading keeps the same shared stage image. Fresh headless captures inspected: Home1440/390, library1440, Today390, Year390, Life390; assets render on light canvas and preserve decorative alt semantics. Fullpage stitching can omit fixed navigation after the initial viewport; actual mobile tiles retain the dock. Native alpha verified on all six generated PNGs; WebP encoding preserves it. No backend or AI-plan behavior changed.

No physical-device or live keyboard pass performed. Prior layout/consistency/performance scripts could not launch Chrome; those checks were not re-run or claimed as passing. Only the installed shoot.mjs succeeded for rendered evidence. The app stays a compact Operate surface, not a full-height marketing landing page.

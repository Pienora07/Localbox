# Contributing to LocalBox

Thank you for contributing to **LocalBox**! Every feature in this repository follows one strict rule: **zero server uploads, zero user tracking, and zero login walls**.

## Local Development

```bash
npm install
npm run dev
```

Before opening a pull request, verify TypeScript and the production bundle:

```bash
npm run lint
npm run build
```

## Guidelines

1. **Client-Side Only**: All file transformations, PDF operations, image compression, and cryptography must execute in the browser using Web APIs or client libraries.
2. **No Telemetry**: Do not add analytics trackers, external telemetry scripts, or third-party ad networks.
3. **Accessibility**: Maintain keyboard navigation, `focus-visible` states, and clean contrast in both light and dark workspace themes.

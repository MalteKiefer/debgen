export interface LocaleCopy {
  skipLink: string
  hero: {
    title: string
    lead: string
  }
  sections: {
    system: string
    software: string
    files: string
    install: string
  }
  software: {
    selected: string
  }
  files: {
    downloadAll: string
  }
  install: {
    debian: string
    vendor: string
    packages: string
  }
  upgrade: {
    title: string
    description: string
    disable: string
    enable: string
    remove: string
  }
  footer: {
    notAffiliated: string
    catalog: string
    source: string
    report: string
  }
  actions: {
    copy: string
    download: string
    copied: string
    downloaded: string
  }
  errors: {
    copyFailed: string
    downloadFailed: string
  }
  trust: {
    review: string
  }
  shell: {
    sections: string
    software: string
    system: string
    all: string
    selected: string
    review: string
    menu: string
    sidebar: string
    preferences: string
    shortcuts: string
    about: string
    close: string
    appearance: string
    style: string
    followSystem: string
    light: string
    dark: string
    fitHint: string
    nothingSelected: string
    nothingSelectedHint: string
    selection: string
    noSoftware: string
    onlyDebian: string
    choose: string
    change: string
    remove: string
    mainHint: string
    contribHint: string
    nonFreeHint: string
    firmwareHint: string
    tagline: string
    website: string
    guides: string
    previousNext: string
    backToSections: string
    moveRows: string
    toggle: string
    closeOverlay: string
  }
  seo: {
    workbenchTitle: string
    workbenchDescription: string
    repositoryDescription: string
    sourceDescription: string
    categoryDescription: string
  }
}

export const en = {
  skipLink: 'Skip to setup',
  hero: { title: 'Let’s set up {release}.', lead: 'Pick your Debian version and the software you want. DebGen writes the source files and shows every command before you run it.' },
  sections: { system: 'Your system', software: 'Your software', files: 'Your files', install: 'How to install' },
  software: { selected: '{count} selected' },
  files: { downloadAll: 'Download all files (.tar)' },
  install: { debian: 'Install the Debian sources', vendor: 'Add the vendor repositories', packages: 'Update and install' },
  upgrade: { title: 'Before a release upgrade', description: 'Disable third-party repositories before you upgrade Debian. After the upgrade, install them again for the new release, or enable them if they do not depend on the codename. Removing keeps installed packages. Some packages add their own source file.', disable: 'Disable', enable: 'Enable again', remove: 'Remove' },
  footer: { notAffiliated: 'Made for Debian users. Not affiliated with the Debian project.', catalog: '{products} apps from {sources} vendor repositories.', source: 'Source on GitHub', report: 'Report a problem' },
  actions: { copy: 'Copy', download: 'Download', copied: 'Copied.', downloaded: 'Downloaded.' },
  errors: { copyFailed: 'Copy failed. Copy the content manually.', downloadFailed: 'Download failed. Save the file manually.' },
  trust: { review: 'Review every source, key, and command before use.' },
  shell: {
    sections: 'Sections',
    software: 'Software',
    system: 'System',
    all: 'All software',
    selected: 'Selected',
    review: 'Review',
    menu: 'Main menu',
    sidebar: 'Sidebar',
    preferences: 'Preferences',
    shortcuts: 'Keyboard shortcuts',
    about: 'About DebGen',
    close: 'Close',
    appearance: 'Appearance',
    style: 'Style',
    followSystem: 'Follow system',
    light: 'Light',
    dark: 'Dark',
    fitHint: 'Software that does not fit your system is greyed out.',
    nothingSelected: 'Nothing selected',
    nothingSelectedHint: 'Turn on software in a category.',
    selection: 'Your selection',
    noSoftware: 'No software selected',
    onlyDebian: 'Only the Debian sources are written.',
    choose: 'Choose',
    change: 'Change',
    remove: 'Remove {product}',
    mainHint: 'Free software, always enabled',
    contribHint: 'Free software that needs non-free parts',
    nonFreeHint: 'Software without a free licence',
    firmwareHint: 'Firmware for Wi-Fi, graphics and more',
    tagline: 'Debian APT sources, generated in your browser',
    guides: 'Install guides', website: 'Website',
    previousNext: 'Previous or next section',
    backToSections: 'Back to sections',
    moveRows: 'Move between rows',
    toggle: 'Toggle software',
    closeOverlay: 'Close search or dialog',
  },
  seo: { workbenchTitle: 'DebGen - Debian Sources List Generator', workbenchDescription: 'Generate secure Debian APT sources lists and signed repository configurations for Debian and 300+ vendor repositories, reviewed before you apply them.', repositoryDescription: 'Review repository provenance, signing keys, packages, and Debian compatibility.', sourceDescription: 'Inspect a package source, its signing key, and supported Debian systems.', categoryDescription: 'Explore verified Debian package sources by category.' },
} satisfies LocaleCopy

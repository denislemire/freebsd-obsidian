# Obsidian 1.15.1 for FreeBSD

Build and install the [Obsidian desktop app](https://obsidian.md/) on FreeBSD amd64.
The desktop app runs on native FreeBSD Electron 43.
It does not require Linux emulation.

This is a local copy of FreeBSD's [textproc/obsidian port](https://github.com/freebsd/freebsd-ports/tree/233a38c3718e2e2b6a03719ae1e886d56c4ef614/textproc/obsidian)
updated from 1.15.0_6 to [1.15.1](https://github.com/obsidianmd/obsidian-releases/releases/tag/v1.15.1).
Only the version, revision and distfile metadata changed. FreeBSD already supplies
the Electron integration through `USES=electronfix:43`.

## Build and install

You need Git and a FreeBSD Ports Collection in `/usr/ports` that includes
`devel/electron43`. If you need a ports tree, follow the
[FreeBSD Handbook](https://docs.freebsd.org/en/books/handbook/ports/#ports-using).
Run the commands marked with `sudo` as root if you use a different privilege tool.

```sh
sudo pkg install git electron43
git clone https://github.com/denislemire/freebsd-obsidian.git
cd freebsd-obsidian/textproc/obsidian
mkdir -p ../../.cache/distfiles
make PORTSDIR=/usr/ports DISTDIR="$PWD/../../.cache/distfiles" USE_PACKAGE_DEPENDS_ONLY=yes package
sudo pkg install "$PWD/work/pkg/obsidian-1.15.1.pkg"
```

Review the [Obsidian terms](https://obsidian.md/terms) when prompted during the build.
The port downloads the upstream archive and checks its SHA256 digest. The build
runs in this checkout and leaves the system ports tree untouched.

If your package repository lacks `electron43`, build it first with
`sudo make -C /usr/ports/devel/electron43 install clean`. Building Electron
from source can take several hours.

Launch `obsidian` from a terminal or select Obsidian in the desktop menu.
The launcher disables automatic updates on first run when no configuration exists.

## Scope

Tested on FreeBSD 16 amd64 with Electron 43.8.12 by opening a vault, editing
a note and verifying the saved file. The bundled CLI was not tested.

This repository contains the FreeBSD port files only. The port marks Obsidian
as restricted for redistribution, so build the package locally. See
[COPYRIGHT](COPYRIGHT) for the FreeBSD Ports Collection notice.

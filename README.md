# Obsidian 1.15.1 for FreeBSD

Build and install the [Obsidian desktop app](https://obsidian.md/) on FreeBSD amd64.
The desktop app runs on native FreeBSD Electron 43 by default, with an
[Electron 45 build option](#electron-45-compatibility).
It does not require Linux emulation.

This is a local copy of FreeBSD's [textproc/obsidian port](https://github.com/freebsd/freebsd-ports/tree/233a38c3718e2e2b6a03719ae1e886d56c4ef614/textproc/obsidian)
updated from 1.15.0_6 to [1.15.1](https://github.com/obsidianmd/obsidian-releases/releases/tag/v1.15.1).
FreeBSD supplies the Electron integration through `electronfix`.
Package revision `1.15.1_2` adds a compatibility launcher for Electron 45.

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
make PORTSDIR=/usr/ports DISTDIR="$PWD/../../.cache/distfiles" USE_PACKAGE_DEPENDS_ONLY=yes MAKE_JOBS_NUMBER=1 PKG_COMPRESSION_LEVEL=3 package
sudo pkg install "$PWD/work/pkg/obsidian-1.15.1_2.pkg"
```

Review the [Obsidian terms](https://obsidian.md/terms) when prompted during the build.
The port downloads the upstream archive and checks its SHA256 digest. The build
runs in this checkout and leaves the system ports tree untouched.

If your package repository lacks `electron43`, build it first with
`sudo make -C /usr/ports/devel/electron43 install clean`. Building Electron
from source can take several hours.

Launch `obsidian` from a terminal or select Obsidian in the desktop menu.
The launcher disables automatic updates on first run when no configuration exists.

## Wayland and hardware acceleration

`WAYLAND_FIX` defaults to **on**. On GNOME Wayland with Intel Iris Xe graphics,
Electron 43.8.12 received mouse clicks but stopped presenting frames. Using
implicit buffer synchronization kept the window responsive with GPU acceleration
enabled.

The port builds a small C tool that changes the first byte of the
`wp_linux_drm_syncobj_manager_v1` interface name in Obsidian's staged Electron
executable. This prevents Electron from binding that interface. System Electron
and the Obsidian app archive stay untouched. The tool runs only at build time.
This workaround depends on Electron's binary layout. The build stops if the
expected string is absent or occurs more than once.

To compare with the installed system Electron, quit Obsidian completely and run
`OBSIDIAN_WAYLAND_FIX=0 obsidian`. This launches the same app archive with
the system Electron executable. A normal `obsidian` launch uses the packaged copy.

To omit the workaround, uncheck `WAYLAND_FIX` in `make config` or add
`OPTIONS_UNSET=WAYLAND_FIX` to the build command. Clean the port's work
directory with `make clean` before changing options. Both variants have the
same package version, so use `pkg install -f` when switching between them.

## Fixing Electron at build time

The [FreeBSD Electron source patch](electron/patch-ui_ozone_platform_wayland_host_wayland__connection.cc)
changes Chromium's Wayland capability check. A FreeBSD kernel version above
6.11 passes Chromium's Linux version comparison even when the port lacks
the corresponding DRM synchronization support. The patch makes FreeBSD
use implicit synchronization without changing the executable after the build.

To use it, copy the patch into the matching Electron port's `files/`
directory before a clean build, or pass its absolute path to the port
through `EXTRA_PATCHES`. Check the port version against the installed version
first. Once the rebuilt Electron package is installed, rebuild Obsidian with
`OPTIONS_UNSET=WAYLAND_FIX`. The port copies Electron at package build time,
so a system Electron update alone won't replace Obsidian's executable.

The patch applied to Chromium 150.0.7871.250, 156.0.8078.129 and 156.0.8078.157.
The modified capability check was compiled and tested separately.

## Electron 45 compatibility

After installing a source-patched `electron45`, run the following in
`textproc/obsidian` to build with Electron 45. The build uses the installed
Electron package. Check its version before building.

```sh
pkg info -x '^electron45'
mkdir -p ../../.cache/distfiles
make PORTSDIR=/usr/ports DISTDIR="$PWD/../../.cache/distfiles" \
    USE_PACKAGE_DEPENDS_ONLY=yes MAKE_JOBS_NUMBER=1 PKG_COMPRESSION_LEVEL=3 \
    OPTIONS_SET=ELECTRON45 OPTIONS_UNSET=WAYLAND_FIX clean package
sudo pkg install "$PWD/work/pkg/obsidian-1.15.1_2.pkg"
```

`ELECTRON45` selects the runtime and the worker compatibility launcher.
`WAYLAND_FIX` controls the separate binary workaround. Leave it off with
a source-patched runtime. Use it with stock Electron if needed.

Obsidian 1.15.1 opened its vault chooser under Electron 45.8.1 but failed to
finish indexing a test vault. The request for `app://obsidian.md/worker.js`
had an initiator origin and no frame. Reading `frame.origin` caused an
exception with and without the Wayland change.

The [compatibility launcher](textproc/obsidian/files/launcher.cjs) passes
normal requests through unchanged. For the exact same-origin worker request
it supplies the initiator origin to Obsidian's existing handler. It rejects
other frameless requests in that handler. Both upstream archives stay intact.
The launcher uses Electron's built-in runtime and needs no separate Node.js
or Python installation. Run the request checks from the repository root with
`ELECTRON_RUN_AS_NODE=1 electron45 tests/worker.cjs`.

See [build and test findings](docs/electron45.md) for the version matrix
and the distinction between the two fixes.

## Scope

Tested on FreeBSD 16 amd64 with Electron 43.8.12 by opening a vault, editing
a note and verifying the saved file. The bundled CLI was not tested.

This repository contains the FreeBSD port files only. The port marks Obsidian
as restricted for redistribution, so build the package locally. See
[COPYRIGHT](COPYRIGHT) for the FreeBSD Ports Collection notice.

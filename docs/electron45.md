# FreeBSD Electron 45 and Obsidian 1.15.1

## Two independent failures

The test machine ran FreeBSD 16-CURRENT amd64 with GNOME on Wayland
and Intel Iris Xe graphics. The desktop app received pointer events, but
sometimes stopped repainting after only a few frames. Switching to XWayland
or disabling GPU acceleration restored input feedback. A separate failure
appeared when opening a vault under Electron 45.

| Test | Observation |
| --- | --- |
| Stock Electron 43.8.12 on GNOME | Clicks reached Wayland. The window stopped updating. |
| Same Electron 43 with the DRM syncobj interface hidden | Settings navigation, scrolling and editing worked on native Wayland with the Intel GPU. |
| Stock [BSD³ Electron 45.8.1](https://bsd3.sh/packages/electron45/) | The trace showed the same syncobj binding and discarded buffer releases. The vault worker failed at startup. |
| Electron 45.8.1 with only the Wayland workaround | The worker still failed. A successful launch of the chooser alone was insufficient. |
| Electron 45.8.1 with the worker launcher | In an isolated Wayland session a test vault opened and an edit was saved to its Markdown file. |

## Buffer synchronization

The [Electron source patch](../electron/patch-ui_ozone_platform_wayland_host_wayland__connection.cc)
changes Chromium's `MinSupportedKernelForLinuxDrmSyncobj()` on FreeBSD.
The original test compares the OS version with Linux 6.11. A FreeBSD 16
version passes that comparison, even though FreeBSD's Electron port
[omits parts of the fence handling](https://github.com/freebsd/freebsd-ports/blob/233a38c3718e2e2b6a03719ae1e886d56c4ef614/devel/electron45/files/patch-ui_ozone_platform_wayland_host_wayland__frame__manager.cc).
Returning false selects the existing fallback. This keeps native Wayland
and GPU compositing enabled.

The workaround in the Obsidian port achieves a similar result by changing
the interface name in its local copy of Electron. Use only the source fix
when building a new Electron package. Applications that copy Electron at
package time must be rebuilt to pick up the new executable.

## Vault worker

Electron 45 exposes the requesting origin as `initiatorOrigin`. Its
[web request API](https://github.com/electron/electron/blob/v45.8.1/docs/api/web-request.md)
also permits a missing frame. For the vault worker, the request was a
`GET` of `app://obsidian.md/worker.js` with type `script` and initiator
`app://obsidian.md`. There was no frame. Obsidian read `frame.origin` and
raised a TypeError.

The [launcher](../textproc/obsidian/files/launcher.cjs) adapts that single
case before invoking the app's request handler. It uses the browser-supplied
initiator and passes the original decision callback through. The
[regression test](../tests/worker.cjs) exercises the permitted case, rejected
frameless requests, and normal framed requests.

## Testing a new build

1. Check the Electron package, Obsidian dependency and FreeBSD ABI.
2. Check that the packaged copy matches the installed Electron executable
   when `WAYLAND_FIX` was disabled at package time.
3. Open an isolated vault with hardware acceleration enabled. Wait for
   indexing, select a note, edit it, quit, and verify the file on disk.
4. In GNOME, switch settings categories repeatedly, scroll, return to the
   editor, and open a second note. Confirm the window continues repainting.
   A nested compositor may omit the syncobj protocol entirely, so this last
   test matters even when the isolated vault check passes.

## Source-patched build results

The FreeBSD 16-CURRENT amd64 build used matching kernel and userland
version 1600033. The Electron recipe was the [BSD³ 45.8.1 build](https://bsd3.sh/packages/electron45/)
at builder revision `fa045c80e510e14f7185f27e3b332e8a78905e28` with the
source patch above and `PORTREVISION=1`. Its pinned FreeBSD ports revision
was `43d6ccc65318a34b975681ae5df710ae5c67e4a0`.

| Package | Build and verification |
| --- | --- |
| `electron45-45.8.1_1` | Chromium 156.0.8078.157. All 43,852 main Ninja steps completed. The patched Wayland object was present in the build log. |
| `obsidian-1.15.1_2` | Built after installing the new runtime, with `ELECTRON45=on` and `WAYLAND_FIX=off`. Package metadata records a dependency on `electron45-45.8.1_1`. |

The two installed executables matched byte for byte. Package checksum and
shared library checks passed. The worker regression tests passed with the
new runtime. The installed `obsidian` launcher opened the isolated vault
under Wayland, accepted an edit and saved the expected Markdown to disk.

In a GNOME session on the Intel Iris Xe, the compositor advertised
`wp_linux_drm_syncobj_manager_v1` and the rebuilt Electron did not bind it.
Electron reported hardware GPU compositing, rasterization and WebGL via
ANGLE and Mesa. No GPU-disable flag or separate Wayland proxy was used.

### Remaining issue on the live desktop

The first GNOME session with the source-patched build saved new notes but
later became unresponsive. A renderer thread used a full core and renderer
memory exceeded 1 GiB. A subsequent profiled launch initially stayed near
450 MiB. The short automated edit test does not establish sustained desktop
responsiveness. The later stall has not been attributed to a specific cause.

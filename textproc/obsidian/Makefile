# This port will not be packaged by the official FreeBSD build cluster, because
# its license doesn't permit redistribution.
#
# See README.md in the overlay for local build instructions.

PORTNAME=	obsidian
PORTVERSION=	1.15.1
PORTREVISION=	2
CATEGORIES=	textproc
# Icon is taken from the Nix build recipe
# https://github.com/NixOS/nixpkgs/blob/de5448dab588ad41aef40f8c7c0c230981656698/pkgs/applications/misc/obsidian/default.nix#L31-L34
MASTER_SITES=	https://github.com/obsidianmd/obsidian-releases/releases/download/v${PORTVERSION}/ \
		https://forum.obsidian.md/uploads/default/original/1X/:icon
DISTFILES=	${DISTNAME}${EXTRACT_SUFX} \
		bf119bd48f748f4fd2d65f2d1bb05d3c806883b5.png:icon
EXTRACT_ONLY=	${DISTNAME}${EXTRACT_SUFX}

MAINTAINER=	arrowd@FreeBSD.org
COMMENT=	Powerful and extensible knowledge base application
WWW=		https://obsidian.md

LICENSE=	EULA
LICENSE_NAME=	End User License Agreement
LICENSE_TEXT=	See https://obsidian.md/terms
LICENSE_PERMS=

USES=		cpe

ELECTRONFIX_MAIN_EXECUTABLE=	obsidian
SUB_FILES=	obsidian
NO_BUILD=	yes

OPTIONS_DEFINE=		ELECTRON45 WAYLAND_FIX
OPTIONS_DEFAULT=	WAYLAND_FIX
OPTIONS_SUB=		yes

ELECTRON45_DESC=	Use Electron 45 with the Obsidian worker compatibility launcher
WAYLAND_FIX_DESC=	Adapt a stock Electron copy for implicit Wayland sync

ELECTRON45_USES=	electronfix:45
ELECTRON45_USES_OFF=	electronfix:43
ELECTRON45_SUB_FILES=	package.json
ELECTRON45_PLIST_SUB=	ARCHIVE_DIR=app/
ELECTRON45_PLIST_SUB_OFF=	ARCHIVE_DIR=""
ELECTRON45_SUB_LIST=	APP_ENTRY=app
ELECTRON45_SUB_LIST_OFF=	APP_ENTRY=app.asar
SUB_LIST+=	APP_VERSION=${PORTVERSION}
WAYLAND_FIX_SUB_LIST=	ELECTRON_VER=${electronfix_ARGS}

do-install:
	cd ${WRKSRC} && ${COPYTREE_SHARE} \* ${STAGEDIR}${DATADIR}
	${INSTALL_SCRIPT} ${WRKDIR}/obsidian ${STAGEDIR}${PREFIX}/bin
	${INSTALL_DATA} ${PATCHDIR}/obsidian.desktop ${STAGEDIR}${DESKTOPDIR}/obsidian.desktop
	${INSTALL_DATA} ${DISTDIR}/bf119bd48f748f4fd2d65f2d1bb05d3c806883b5.png ${STAGEDIR}${PREFIX}/share/pixmaps/obsidian.png
	@${MKDIR} ${STAGEDIR}${PREFIX}/share/metainfo
	${INSTALL_DATA} ${FILESDIR}/md.obsidian.obsidian.appdata.xml ${STAGEDIR}${PREFIX}/share/metainfo/

# Electron 45 has no standalone ANGLE libraries. Install the two upstream
# archives intact under resources/app, next to the compatibility launcher.
post-stage-ELECTRON45-on:
	${RM} ${STAGEDIR}${DATADIR}/libEGL.so ${STAGEDIR}${DATADIR}/libGLESv2.so
	${MKDIR} ${STAGEDIR}${DATADIR}/resources/app
	cd ${STAGEDIR}${DATADIR}/resources && ${MV} app.asar app.asar.unpacked obsidian.asar icon.png app/
	${INSTALL_DATA} ${FILESDIR}/launcher.cjs ${WRKDIR}/package.json ${STAGEDIR}${DATADIR}/resources/app/

# electronfix copies the executable after post-install. Only modify that copy.
post-stage-WAYLAND_FIX-on:
	${CC} ${CFLAGS} -o ${WRKDIR}/wayland-fix ${FILESDIR}/wayland-fix.c ${LDFLAGS}
	${CHMOD} u+w ${STAGEDIR}${DATADIR}/obsidian
	${WRKDIR}/wayland-fix ${STAGEDIR}${DATADIR}/obsidian
	${CHMOD} ${BINMODE} ${STAGEDIR}${DATADIR}/obsidian

.include <bsd.port.mk>

/* Build tool for the private Electron executable staged by electronfix.
 * Electron 43 on FreeBSD can bind the DRM syncobj protocol without
 * processing buffer releases. Make its registry lookup miss so that it
 * uses implicit synchronization, as on compositors without this global.
 */
#include <sys/mman.h>
#include <sys/stat.h>

#include <err.h>
#include <fcntl.h>
#include <string.h>
#include <unistd.h>

int
main(int argc, char **argv)
{
	static const char protocol[] = "wp_linux_drm_syncobj_manager_v1";
	struct stat st;
	const char *data, *match, *end;
	int fd;

	if (argc != 2)
		errx(1, "usage: wayland-fix staged-executable");
	fd = open(argv[1], O_RDWR | O_NOFOLLOW);
	if (fd == -1 || fstat(fd, &st) == -1)
		err(1, "%s", argv[1]);
	if (!S_ISREG(st.st_mode) || st.st_nlink != 1 || st.st_size < 4)
		errx(1, "expected a private copy of Electron");
	data = mmap(NULL, st.st_size, PROT_READ, MAP_PRIVATE, fd, 0);
	if (data == MAP_FAILED)
		err(1, "mmap");
	if (memcmp(data, "\177ELF", 4) != 0)
		errx(1, "expected an ELF executable");

	/* Include the NUL terminator. The linker can pool this name as the
	 * suffix of a longer diagnostic string, so do not assume a prefix. */
	match = memmem(data, st.st_size, protocol, sizeof(protocol));
	end = data + st.st_size;
	if (match == NULL || memmem(match + 1, end - (match + 1),
	    protocol, sizeof(protocol)) != NULL)
		errx(1, "expected exactly one %s string; review Electron or "
		    "build with OPTIONS_UNSET=WAYLAND_FIX", protocol);
	if (pwrite(fd, "x", 1, match - data) != 1)
		err(1, "write protocol name");
	if (close(fd) == -1)
		err(1, "close");
	return (0);
}

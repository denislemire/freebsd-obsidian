--- ui/ozone/platform/wayland/host/wayland_connection.cc.orig
+++ ui/ozone/platform/wayland/host/wayland_connection.cc
@@ -127,2 +127,7 @@
 bool MinSupportedKernelForLinuxDrmSyncobj() {
+#if defined(__FreeBSD__)
+  // FreeBSD version numbers cannot establish Linux DRM syncobj support.
+  // Use implicit buffer synchronization until explicit release is supported.
+  return false;
+#else
   int major, minor, build;
@@ -136,2 +141,3 @@
   return major > 6 || (major == 6 && minor >= 11);
+#endif
 }

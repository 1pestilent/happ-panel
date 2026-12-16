include $(TOPDIR)/rules.mk

PKG_NAME:=happ-panel
PKG_VERSION:=1.0.0
PKG_RELEASE:=2
PKGARCH:=all
PKG_LICENSE:=MIT
PKG_MAINTAINER:=1pestilent

include $(INCLUDE_DIR)/package.mk

define Package/happ-panel
  SECTION:=net
  CATEGORY:=Network
  TITLE:=Happ/Re:HomeProxy web panel
  DEPENDS:=+ucode +uhttpd +curl +coreutils-base64 +happ-proxy +luci-app-re-homeproxy +sing-box-extended
endef

define Package/happ-panel/description
  Compact web panel for HAPP subscriptions and Re:HomeProxy nodes.
endef

define Package/happ-panel/conffiles
/etc/config/happ-panel
endef

define Build/Compile
endef

define Package/happ-panel/install
	$(INSTALL_DIR) $(1)/www/cgi-bin
	$(INSTALL_BIN) ./files/www/cgi-bin/happ-form $(1)/www/cgi-bin/
	$(INSTALL_DIR) $(1)/www
	$(INSTALL_DATA) ./files/www/happ.html $(1)/www/
	$(INSTALL_DATA) ./files/www/luci.html $(1)/www/
	$(INSTALL_DIR) $(1)/root
	$(INSTALL_BIN) ./files/root/update-subscriptions.sh $(1)/root/
	$(INSTALL_BIN) ./files/root/update-vpn-job.sh $(1)/root/
	$(INSTALL_BIN) ./files/root/update-packages-job.sh $(1)/root/
	$(INSTALL_BIN) ./files/root/update-traffic.sh $(1)/root/
	$(INSTALL_BIN) ./files/root/happ-panel-apply.sh $(1)/root/
	$(INSTALL_DATA) ./files/root/happ-index.html $(1)/root/
	$(INSTALL_DIR) $(1)/etc/config
	$(INSTALL_CONF) ./files/etc/config/happ-panel $(1)/etc/config/
	$(INSTALL_DIR) $(1)/usr/share/happ-panel/re-homeproxy
	$(INSTALL_DATA) ./files/usr/share/happ-panel/re-homeproxy/* $(1)/usr/share/happ-panel/re-homeproxy/
	$(INSTALL_DIR) $(1)/usr/share/happ-panel/resources
	$(INSTALL_DATA) ./files/usr/share/happ-panel/resources/* $(1)/usr/share/happ-panel/resources/
endef

define Package/happ-panel/postinst
#!/bin/sh
[ -n "$${IPKG_INSTROOT}" ] && exit 0
/root/happ-panel-apply.sh
exit 0
endef

$(eval $(call BuildPackage,happ-panel))

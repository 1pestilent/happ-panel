include $(TOPDIR)/rules.mk

PKG_NAME:=vlessia
PKG_VERSION:=2.0.0
PKG_RELEASE:=1
PKGARCH:=all
PKG_LICENSE:=MIT
PKG_MAINTAINER:=1pestilent

include $(INCLUDE_DIR)/package.mk

define Package/vlessia
  SECTION:=net
  CATEGORY:=Network
  TITLE:=Vlessia - VLESS/Re:HomeProxy web panel
  DEPENDS:=+ucode +uhttpd +curl +coreutils-base64 +happ-proxy +luci-app-re-homeproxy +sing-box-extended
endef

define Package/vlessia/description
  Vlessia - web panel for Re:HomeProxy and subscriptions.
endef

define Package/vlessia/conffiles
/etc/config/vlessia
endef

define Build/Compile
endef

define Package/vlessia/install
	$(INSTALL_DIR) $(1)/www/cgi-bin
	$(INSTALL_BIN) ./files/www/cgi-bin/vlessia-form $(1)/www/cgi-bin/
	$(INSTALL_DIR) $(1)/www
	$(INSTALL_DATA) ./files/www/vlessia.html $(1)/www/
	$(INSTALL_DATA) ./files/www/luci.html $(1)/www/
	$(INSTALL_DIR) $(1)/root
	$(INSTALL_BIN) ./files/root/update-subscriptions.sh $(1)/root/
	$(INSTALL_BIN) ./files/root/update-vpn-job.sh $(1)/root/
	$(INSTALL_BIN) ./files/root/update-packages-job.sh $(1)/root/
	$(INSTALL_BIN) ./files/root/update-traffic.sh $(1)/root/
	$(INSTALL_BIN) ./files/root/vlessia-apply.sh $(1)/root/
	$(INSTALL_DATA) ./files/root/vlessia-index.html $(1)/root/
	$(INSTALL_DIR) $(1)/etc/config
	$(INSTALL_CONF) ./files/etc/config/vlessia $(1)/etc/config/
	$(INSTALL_DIR) $(1)/usr/share/vlessia/re-homeproxy
	$(INSTALL_DATA) ./files/usr/share/vlessia/re-homeproxy/* $(1)/usr/share/vlessia/re-homeproxy/
	$(INSTALL_DIR) $(1)/usr/share/vlessia/resources
	$(INSTALL_DATA) ./files/usr/share/vlessia/resources/* $(1)/usr/share/vlessia/resources/
	$(INSTALL_DIR) $(1)/usr/share/luci/menu.d
	$(INSTALL_DATA) ./files/usr/share/luci/menu.d/luci-app-vlessia.json $(1)/usr/share/luci/menu.d/
	$(INSTALL_DIR) $(1)/www/vlessia/views
	$(INSTALL_DATA) ./files/www/vlessia/index.html $(1)/www/vlessia/
	$(INSTALL_DATA) ./files/www/vlessia/favicon.svg $(1)/www/vlessia/
	$(INSTALL_DATA) ./files/www/vlessia/styles.css $(1)/www/vlessia/
	$(INSTALL_DATA) ./files/www/vlessia/*.js $(1)/www/vlessia/
	$(INSTALL_DATA) ./files/www/vlessia/views/*.js $(1)/www/vlessia/views/
	$(INSTALL_DIR) $(1)/www/luci-static/resources/view/vlessia
	$(INSTALL_DATA) ./files/www/luci-static/resources/view/vlessia/overview.js $(1)/www/luci-static/resources/view/vlessia/
endef

define Package/vlessia/postinst
#!/bin/sh
[ -n "$${IPKG_INSTROOT}" ] && exit 0
/root/vlessia-apply.sh
exit 0
endef

$(eval $(call BuildPackage,vlessia))

import { withI18n } from "@marvin-season/i18n-ast/next";

export default withI18n({
  async redirects() {
    return [{ source: "/admin.html", destination: "/admin", permanent: true }];
  },
});

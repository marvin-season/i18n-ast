import { withI18n } from "i18n-ast/next";

export default withI18n({
  async redirects() {
    return [{ source: "/admin.html", destination: "/admin", permanent: true }];
  },
});

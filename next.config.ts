import { withI18n } from "@marvin-season/i18n-ast/next";

export default withI18n({
  async redirects() {
    return [
      ...["", "/examples/cart", "/examples/meeting"].map((path) => ({
        source: path || "/",
        destination: "/zh" + path,
        permanent: false,
      })),
      { source: "/admin.html", destination: "/admin", permanent: true },
    ];
  },
});

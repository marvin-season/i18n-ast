module.exports = function transLoader(source) {
  const callback = this.async();
  import("./dist/extract.js")
    .then(({ transformTrans }) => transformTrans(source, this.resourcePath))
    .then((transformed) => callback(null, transformed), callback);
};

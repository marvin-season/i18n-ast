module.exports = function transLoader(source) {
  const callback = this.async();
  import("./extract.ts")
    .then(({ transformTrans }) => transformTrans(source, this.resourcePath))
    .then((transformed) => callback(null, transformed), callback);
};

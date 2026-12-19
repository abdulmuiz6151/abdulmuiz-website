const statusLine = document.querySelector('[role=status]');
Promise.all(Array.from(document.images, async image => {
  await image.decode();
  if (image.naturalWidth !== 64 || image.naturalHeight !== 64) throw Error();
})).then(() => {
  statusLine.textContent = 'All three images decoded at 64 × 64.';
}).catch(() => {
  statusLine.textContent = 'Image validation failed.';
});

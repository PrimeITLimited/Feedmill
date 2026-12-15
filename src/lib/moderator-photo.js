export function validateModeratorPhoto(value) {
  if (value === '') return '';
  if (typeof value !== 'string' || value.length > 333400 || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)) throw Error('Select a JPEG, PNG or WebP under 250 KB');
  const [header, encoded] = value.split(',');
  const bytes = Buffer.from(encoded, 'base64');
  const valid = header.includes('/jpeg') ? bytes.subarray(0,3).equals(Buffer.from([255,216,255])) : header.includes('/png') ? bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) : bytes.toString('ascii',0,4)==='RIFF' && bytes.toString('ascii',8,12)==='WEBP';
  if (!valid || bytes.length > 250000 || bytes.toString('base64') !== encoded) throw Error('Invalid profile picture');
  return value;
}

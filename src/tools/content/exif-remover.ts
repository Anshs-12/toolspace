import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'EXIF remover for JPEG and PNG',
  lede: 'Drop a photo to see what it carries, such as camera model, date and a GPS location, and download a copy without it. The picture is not re-encoded, so quality stays exactly the same. You can keep the rotation tag so phone photos stay upright. Runs in your browser; your files are not uploaded.',
  steps: [
    { title: 'Drop your photos', body: 'JPG or PNG, one or many. The list shows what each file contains.' },
    { title: 'Check what was found', body: 'Camera make and model, dates, a GPS point if there is one, XMP and comment blocks.' },
    { title: 'Download the clean copy', body: 'The new file has the same name with -clean added. Your original is not changed.' },
  ],
  faq: [
    { q: 'What is EXIF data?', a: 'A block of details a camera or phone writes into a photo: make and model, date, settings and often the GPS location. XMP and IPTC blocks can add titles, authors and keywords.' },
    { q: 'Is the image quality changed?', a: 'No. The tool copies the file and leaves out the metadata blocks. It does not decode or re-compress the picture.' },
    { q: 'Why keep the rotation tag?', a: 'Many phones store a photo sideways and set a tag that tells viewers to turn it. If you remove the tag, the photo can show up rotated. With the option on, only that one tag is written back and everything else is removed.' },
    { q: 'What stays in the file?', a: 'Everything that is not metadata, including the picture data and the colour profile. Anything in the file name, or visible in the picture, also stays.' },
    { q: 'Is my photo uploaded?', a: 'No. The file is read and rewritten in your browser tab.' },
  ],
  example: {
    intro: 'What the tool reports for a phone photo, and what is left after.',
    inputLabel: 'found in this file',
    input: 'Camera make: ExampleCam\nDate taken: 2024:05:06 07:08:09\nGPS location: 0.00000, 0.00000\nRotation: rotated 90° clockwise\nXMP block',
    outputLabel: 'clean copy',
    output: 'Rotation tag only (if kept)\nNo camera, date, GPS or XMP',
    note: 'The Load example button builds a sample photo with made-up metadata so you can try it.',
  },
  mistakes: [
    { title: 'Posting the original', body: 'A photo straight from a phone often carries its GPS location. Share the cleaned copy if the place matters.' },
    { title: 'Trusting a screenshot of a photo', body: 'A screenshot usually has no GPS, but it can still carry device and software details. Check it here.' },
    { title: 'Forgetting other clues', body: 'Metadata is only one source. A street sign, a face or the file name can give the same information away.' },
  ],
  sources: [
    { title: 'Exif Exchangeable Image File Format, Version 2.2 (Library of Congress)', url: 'https://www.loc.gov/preservation/digital/formats/fdd/fdd000146.shtml', about: 'compressed Exif files are JPEG with metadata in APP1 and APP2 application segments' },
    { title: 'PNG specification, third edition (W3C)', url: 'https://www.w3.org/TR/png-3/', about: 'the text, time and Exif chunks of a PNG file' },
  ],
  related: ['image-compressor', 'image-resizer', 'favicon-generator', 'qr-code'],
};

export default content;

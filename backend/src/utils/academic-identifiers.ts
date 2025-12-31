export const extractAcademicIdentifiers = (text: string) => {
  const doiRegex = /\b(10\.\d{4,}(?:\.\d+)*\/(?:(?!["&'<>])\S)+)\b/gi;
  const issnRegex = /\b(\d{4}-\d{3}[DX])\b/gi;
  const isbnRegex = /\b(?:ISBN(?:-1[03])?:? )?(?=[0-9X]{10}$|(?=(?:[0-9]+[- ]){3})[0-9- ]{13}$|97[89][0-9]{10}$|(?=(?:[0-9]+[- ]){4})[0-9- ]{17}$)(?:97[89][- ]?)?[0-9]{1,5}[- ]?[0-9]+[- ]?[0-9]+[- ]?[0-9X]\b/gi;

  const doi = Array.from(text.matchAll(doiRegex), m => m[1]);
  const issn = Array.from(text.matchAll(issnRegex), m => m[1]);
  const isbn = Array.from(text.matchAll(isbnRegex), m => m[0]);

  return {
    doi: doi.length > 0 && doi[0] ? doi[0].replace(/[.,;]$/, "") : null,
    issn: issn.length > 0 && issn[0] ? issn[0] : null,
    isbn: isbn.length > 0 && isbn[0] ? isbn[0].replace(/[-\s]/g, "") : null
  };
};

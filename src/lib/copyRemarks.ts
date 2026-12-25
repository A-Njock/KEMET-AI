// Conversations kept on a device since before our law titles were cleaned still hold remarks about our copy, such as
// "(copie non officielle)". The page's own warning covers them. The brain does the same in case.py (clean_title).
// Author: A.Njock

const REMARK = "(?:texte lu par reconnaissance|(?:version consolidée|transcription|copie) non officielle(?: du texte français ancien| et incomplète)?"
  + "|copie (?:numérisée|dactylographiée))(?:, à vérifier(?: sur le Journal officiel)?|, avec des fautes dans l['’]original)?\\s*[,;:]?\\s*";
const ALONE = new RegExp(`\\s*\\(${REMARK}\\)`, 'gi');
const BEFORE_MORE = new RegExp(`\\(${REMARK}`, 'gi');     // what follows is about the law itself: it stays

export const withoutCopyRemarks = (text: string) => text.replace(ALONE, '').replace(BEFORE_MORE, '(');

import re
import unicodedata

PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹"
ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩"
LATIN_DIGITS = "0123456789"


def normalize_digits(value: str) -> str:
    table = {}
    for index, digit in enumerate(PERSIAN_DIGITS + ARABIC_DIGITS):
        table[ord(digit)] = LATIN_DIGITS[index % 10]
    return value.translate(table)


def normalize_for_search(value: str | None) -> str:
    if not value:
        return ""
    text = unicodedata.normalize("NFKC", str(value)).lower()
    text = normalize_digits(text)
    text = (
        text.replace("ي", "ی")
        .replace("ك", "ک")
        .replace("ۀ", "ه")
        .replace("ة", "ه")
        .replace("\u200c", " ")
        .replace("\u200f", " ")
        .replace("\u200e", " ")
    )
    text = re.sub(r"[\u064b-\u065f\u0670]", "", text)
    text = re.sub(r"[\u0640]", "", text)
    text = re.sub(r"[^\w\u0600-\u06ff ]+", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def search_tokens(value: str | None) -> list[str]:
    return [token for token in normalize_for_search(value).split(" ") if token]

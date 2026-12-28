//! Shared filter for member-authored text. Match whole terms, including split and masked spellings.
pub fn inappropriate(text: &str) -> bool {
    use unicode_normalization::{char::is_combining_mark, UnicodeNormalization};
    let mut normalized = String::new();
    for ch in text.nfkd().flat_map(char::to_lowercase) {
        if is_combining_mark(ch) {
            continue;
        }
        normalized.push(match ch {
            '1' | '!' | 'і' | 'ı' | '|' => 'i',
            '0' | 'ο' | 'о' => 'o',
            '3' | 'е' => 'e',
            '4' | '@' | 'а' => 'a',
            '$' | '5' | 'ѕ' => 's',
            '7' | '+' => 't',
            '8' => 'b',
            'υ' => 'u',
            'с' => 'c',
            'к' => 'k',
            'х' => 'x',
            'a'..='z' | '*' => ch,
            _ => ' ',
        });
    }
    if normalized.contains("***") {
        return true;
    }
    contains_blocked_words(&normalized) || contains_blocked_words(&text.to_lowercase())
}

fn contains_blocked_words(text: &str) -> bool {
    static TERMS: std::sync::LazyLock<Vec<String>> = std::sync::LazyLock::new(|| {
        serde_json::from_str::<Vec<String>>(include_str!("../assets/moderation.json"))
            .expect("valid moderation dictionary")
            .into_iter()
            .map(|word| word.replace(' ', ""))
            .collect()
    });
    let max = TERMS.iter().map(String::len).max().unwrap_or_default();
    let parts: Vec<_> = text
        .split(|c: char| !c.is_ascii_alphabetic() && c != '*')
        .filter(|s| !s.is_empty())
        .collect();
    for start in 0..parts.len() {
        let mut candidate = String::new();
        let mut folded = String::new();
        for part in &parts[start..] {
            candidate.push_str(part);
            for ch in part.chars() {
                if !folded.ends_with(ch) {
                    folded.push(ch);
                }
            }
            if candidate.len() > max * 8 || folded.len() > max {
                break;
            }
            if TERMS.iter().any(|term| {
                [&candidate, &folded].iter().any(|word| {
                    word.len() == term.len()
                        && word
                            .bytes()
                            .zip(term.bytes())
                            .all(|(a, b)| a == b || a == b'*')
                })
            }) {
                return true;
            }
        }
    }
    false
}

#[test]
fn moderation() {
    for text in [
        "***",
        "sh1t",
        "b!tch",
        "shít",
        "f**k",
        "f.u.c.k",
        "ＦＵＣＫ",
        "shit!",
        "shiiiit",
        "sh\u{200b}it",
    ] {
        assert!(inappropriate(text), "{text}");
    }
    assert!(!inappropriate(
        "Dear Professor, I would like to assist with your class project."
    ));
}

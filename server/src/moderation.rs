//! Shared filter for member-authored text. Match whole terms, including split and masked spellings.
pub fn inappropriate(text: &str) -> bool {
    use unicode_normalization::{char::is_combining_mark, UnicodeNormalization};
    let plain: String = text
        .nfkd()
        .flat_map(char::to_lowercase)
        .filter(|ch| !is_combining_mark(*ch))
        .collect();
    let mut normalized = String::new();
    for ch in without_numbers(&plain).chars() {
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

/// Blanks out numbers that stand alone, such as "4:55" or "$5". Their digits aren't letters in
/// disguise. A digit inside a word, as in "sh1t", stays.
fn without_numbers(text: &str) -> String {
    let in_word = |c: char| c.is_alphanumeric() || "@$!|+*".contains(c);
    let mut result = String::new();
    let mut rest = text;
    while let Some(first) = rest.chars().next() {
        let end = rest
            .find(|c| in_word(c) != in_word(first))
            .unwrap_or(rest.len());
        let (run, after) = rest.split_at(end);
        let digits = run.strip_prefix('$').unwrap_or(run);
        let number = !digits.is_empty() && digits.bytes().all(|b| b.is_ascii_digit());
        result.push_str(if number { " " } else { run });
        rest = after;
    }
    result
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
        "5hit",
        "a55",
        "@$$",
    ] {
        assert!(inappropriate(text), "{text}");
    }
    for text in [
        "Can we meet at 4:55 PM?",
        "My GPA is 4.55",
        "a 55 minute session",
        "I teach this as 5 students listen",
        "Room 455, with a $5 budget",
    ] {
        assert!(!inappropriate(text), "{text}");
    }
    assert!(!inappropriate(
        "Dear Professor, I would like to assist with your class project."
    ));
}

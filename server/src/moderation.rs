//! Shared filter for member-authored text. Matches whole words, including split and masked
//! spellings. Keep it in step with `shared/moderation.mts`.

use std::sync::LazyLock;

pub fn inappropriate(text: &str) -> bool {
    use unicode_normalization::{char::is_combining_mark, UnicodeNormalization};
    let plain: String = text
        .nfkd()
        .flat_map(char::to_lowercase)
        .filter(|ch| !is_combining_mark(*ch) && !invisible(*ch))
        .collect();
    let normalized: String = without_numbers(&plain)
        .chars()
        .map(|ch| match ch {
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
            _ => ch,
        })
        .collect();
    contains_blocked_words(&normalized) || contains_blocked_words(&text.to_lowercase())
}

/// Characters that take no space, which can hide inside a word.
fn invisible(ch: char) -> bool {
    matches!(
        ch,
        '\u{ad}' | '\u{200b}'..='\u{200f}' | '\u{2060}' | '\u{feff}'
    )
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

/// The blocked words and phrases, each as a list of its words.
static TERMS: LazyLock<Vec<Vec<String>>> = LazyLock::new(|| {
    serde_json::from_str::<Vec<String>>(include_str!("../assets/moderation.json"))
        .expect("valid moderation dictionary")
        .iter()
        .map(|term| term.split(' ').map(String::from).collect())
        .collect()
});

/// Look at each word with its punctuation taken out ("f.u.c.k"), at letters spaced apart
/// ("f u c k"), and at whole phrases. Other words next to each other are never joined, so
/// "graded as S tier" is fine.
fn contains_blocked_words(text: &str) -> bool {
    let mut words = Vec::new();
    let mut spaced = Vec::new();
    for word in text.split_whitespace() {
        let parts: Vec<&str> = word
            .split(|c: char| !c.is_ascii_alphabetic() && c != '*')
            .filter(|part| !part.is_empty())
            .collect();
        let joined = parts.concat();
        if joined.len() == 1 {
            spaced.extend(parts);
        } else {
            if any_blocked(&spaced) || any_blocked(&parts) {
                return true;
            }
            spaced.clear();
        }
        if !joined.is_empty() {
            words.push(joined);
        }
    }
    any_blocked(&spaced)
        || TERMS.iter().filter(|term| term.len() > 1).any(|phrase| {
            words.windows(phrase.len()).any(|run| {
                run.iter()
                    .zip(phrase)
                    .all(|(word, term)| spells(word, term))
            })
        })
}

/// Whether some of these parts, joined in order, spell a blocked word.
fn any_blocked(parts: &[&str]) -> bool {
    static JOINED: LazyLock<Vec<String>> =
        LazyLock::new(|| TERMS.iter().map(|term| term.concat()).collect());
    let max = JOINED.iter().map(String::len).max().unwrap_or_default();
    for start in 0..parts.len() {
        let mut candidate = String::new();
        // The same text with repeated letters taken out, for "shiiiit".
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
            if JOINED
                .iter()
                .any(|term| spells(&candidate, term) || spells(&folded, term))
            {
                return true;
            }
        }
    }
    false
}

/// Whether `word` is `term`, where a star can stand for any letter but the first. A star at the
/// start is a bullet point or bold text.
fn spells(word: &str, term: &str) -> bool {
    word.len() == term.len()
        && !word.starts_with('*')
        && word
            .bytes()
            .zip(term.bytes())
            .all(|(a, b)| a == b || a == b'*')
}

#[test]
fn moderation() {
    for text in [
        "f***",
        "sh1t",
        "b!tch",
        "shít",
        "f**k",
        "f.u.c.k",
        "f u c k",
        "you sh.it",
        "go kill yourself!",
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
        "* Hit every sales target in 2026",
        "*** Experience ***",
        "**********",
        "Managed S&P 500 funds",
        "My project was graded as S tier",
        "Plan B, as SAT scores are due",
    ] {
        assert!(!inappropriate(text), "{text}");
    }
    assert!(!inappropriate(
        "Dear Professor, I would like to assist with your class project."
    ));
}

//! Input checks shared by every reducer. The client checks too, but these are the real ones.

use crate::moderation::inappropriate;
use spacetimedb::Timestamp;
use std::time::Duration;

const YEAR: Duration = Duration::from_secs(366 * 24 * 60 * 60);

/// A date in the future, but within a year. A browser can't even show a date that is much
/// further away, so one bad row would break the page for everyone.
pub fn upcoming(label: &str, now: Timestamp, at: Timestamp) -> Result<(), String> {
    if at <= now {
        return Err(format!("Choose a {label} in the future."));
    }
    if at > now + YEAR {
        return Err(format!("Choose a {label} within the next year."));
    }
    Ok(())
}

/// Stops one account from filling the site: at most `max` of something.
pub fn limit(count: usize, max: usize, message: &str) -> Result<(), String> {
    if count >= max {
        return Err(message.into());
    }
    Ok(())
}

/// Trim `value` and make sure it has between `min` and `max` characters.
pub fn text(label: &str, value: &str, min: usize, max: usize) -> Result<String, String> {
    let value = bounded(label, value, min, max)?;
    if inappropriate(&value) {
        // In a long text such as a résumé, say where to look.
        let line = value.lines().find(|line| inappropriate(line));
        let start: String = line.unwrap_or_default().trim().chars().take(60).collect();
        return Err(if value.lines().count() > 1 && !start.is_empty() {
            format!("{label} contains profanity or abusive language. Please rephrase the line that starts \"{start}\".")
        } else {
            format!("{label} contains profanity or abusive language. Please rephrase it.")
        });
    }
    Ok(value)
}

/// Machine data and credentials must not be interpreted as natural language.
pub fn bounded(label: &str, value: &str, min: usize, max: usize) -> Result<String, String> {
    let value = value.trim();
    let length = value.chars().count();
    if length < min {
        return Err(if min == 1 {
            format!("{label} is required.")
        } else {
            format!("{label} needs at least {min} characters.")
        });
    }
    if length > max {
        return Err(format!("{label} can have {max} characters at most."));
    }
    Ok(value.to_string())
}

/// A link that is safe to show as a button: `https://` only, so `javascript:` can't get in.
pub fn https_link(label: &str, value: &str) -> Result<String, String> {
    let link = bounded(label, value, 1, 500)?;
    let host = link.strip_prefix("https://").unwrap_or("");
    if host.is_empty() || link.contains(char::is_whitespace) {
        return Err(format!("{label} must be a full https:// link."));
    }
    Ok(link)
}

/// Lowercase an email and check its shape. Only a real message proves that it exists.
pub fn email(value: &str) -> Result<String, String> {
    let email = bounded("Email", value, 3, 254)?.to_lowercase();
    let valid = match email.split_once('@') {
        Some((name, domain)) => {
            !name.is_empty()
                && !domain.contains('@')
                && domain.contains('.')
                && !domain.starts_with('.')
                && !domain.ends_with('.')
                && !email.contains(char::is_whitespace)
        }
        None => false,
    };
    if valid {
        Ok(email)
    } else {
        Err("Enter a valid email address.".into())
    }
}

/// A random code made in someone's browser. The server can't make a good one: its random
/// numbers start from the clock, so anyone who knows the time could work them out.
pub fn secret(value: &str) -> Result<String, String> {
    let code = bounded("Code", value, 24, 128)?;
    if !code.chars().all(|c| c.is_ascii_alphanumeric()) {
        return Err("That code isn't valid.".into());
    }
    Ok(code)
}

/// 10 to 200 characters with a letter and a digit. The upper limit keeps hashing quick.
pub fn password(value: &str) -> Result<(), String> {
    let length = value.chars().count();
    let has_letter = value.chars().any(char::is_alphabetic);
    let has_digit = value.chars().any(|c| c.is_ascii_digit());
    if (10..=200).contains(&length) && has_letter && has_digit {
        Ok(())
    } else {
        Err("Use a password with at least 10 characters, a letter and a number.".into())
    }
}

/// A JPEG written as text (`data:image/jpeg;base64,…`). Everyone downloads every photo, so the
/// limit is about 18 KB.
pub fn small_jpeg(value: &str) -> Result<(), String> {
    let data = value.strip_prefix("data:image/jpeg;base64,").unwrap_or("");
    let is_base64 = data
        .bytes()
        .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'+' | b'/' | b'='));
    if data.is_empty() || !is_base64 {
        return Err("Choose a photo.".into());
    }
    if data.len() > 24_000 {
        return Err("That photo is too large. Try another one.".into());
    }
    Ok(())
}

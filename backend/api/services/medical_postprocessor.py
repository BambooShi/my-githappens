"""
Grammar-based post-processor for transcription text.
Uses LanguageTool (if available) or falls back to spell-checking for typo detection.
All processing is done server-side to maintain patient confidentiality.
"""

import logging
import re

logger = logging.getLogger(__name__)

grammar_tool = None
spell_checker = None
GRAMMAR_TOOL_AVAILABLE = False
SPELL_CHECKER_AVAILABLE = False

# Try to initialize LanguageTool (requires Java)
try:
    from language_tool_python import LanguageTool
    grammar_tool = LanguageTool('en-US')
    GRAMMAR_TOOL_AVAILABLE = True
    logger.info("LanguageTool initialized successfully")
except ImportError:
    logger.warning("language_tool_python not installed. Using spell-checker fallback.")
except Exception as e:
    logger.warning(f"Failed to initialize LanguageTool (Java may not be installed): {str(e)}. Using spell-checker fallback.")

# Fallback: Initialize spell checker
try:
    from spellchecker import SpellChecker
    spell_checker = SpellChecker(language='en')
    SPELL_CHECKER_AVAILABLE = True
    logger.info("PySpellChecker initialized as fallback")
except ImportError:
    logger.warning("pyspellchecker not installed. Grammar checking will be limited.")
except Exception as e:
    logger.warning(f"Failed to initialize spell checker: {str(e)}")

if not GRAMMAR_TOOL_AVAILABLE and not SPELL_CHECKER_AVAILABLE:
    logger.warning("No grammar/spell checking tools available. Install language-tool-python or ensure pyspellchecker is installed.")


def detect_grammar_issues(text):
    """
    Detect grammar errors, typos, and contextually out-of-place words.
    Uses LanguageTool if available, falls back to spell-checking.
    
    Args:
        text: Transcribed text
        
    Returns:
        list: List of detected issues with suggestions
    """
    # Try LanguageTool first (comprehensive)
    if GRAMMAR_TOOL_AVAILABLE:
        try:
            matches = grammar_tool.check(text)
            issues = []
            
            for match in matches:
                # Filter out certain rule types that might be too noisy
                # but focus on spelling, typos, and grammar
                if match.category in ['TYPOS', 'SPELLING', 'GRAMMAR', 'COMPOUNDING']:
                    issue = {
                        "offset": match.offset,  # Character position in text
                        "length": match.length,  # Length of problematic text
                        "original": text[match.offset:match.offset + match.length],
                        "suggestions": match.replacements[:3],  # Top 3 suggestions
                        "message": match.message,
                        "rule_id": match.ruleId,
                        "category": match.category,
                        "context_before": text[max(0, match.offset - 30):match.offset],
                        "context_after": text[match.offset + match.length:min(len(text), match.offset + match.length + 30)],
                    }
                    issues.append(issue)
            
            return issues
        except Exception as e:
            logger.error(f"Error with LanguageTool: {str(e)}", exc_info=True)
            logger.info("Falling back to spell checker")
    
    # Fallback to spell checker
    if SPELL_CHECKER_AVAILABLE:
        try:
            issues = []
            
            # Use regex to find word boundaries and track positions
            word_pattern = re.compile(r'\b\w+\b')
            
            for match in word_pattern.finditer(text):
                word = match.group()
                offset = match.start()
                
                # Check if word is misspelled
                if not spell_checker.known({word}):
                    # Word is misspelled, get suggestions
                    misspelled = spell_checker.edit_distance_1(word)
                    candidates = spell_checker.known(misspelled)
                    
                    if candidates:
                        # Get surrounding context (preserve original spacing)
                        context_start = max(0, offset - 30)
                        context_end = min(len(text), offset + len(word) + 30)
                        
                        issue = {
                            "offset": offset,
                            "length": len(word),
                            "original": word,
                            "suggestions": list(candidates)[:3],
                            "message": f"Possible misspelling: {word}",
                            "rule_id": "SPELLING",
                            "category": "SPELLING",
                            "context_before": text[context_start:offset],
                            "context_after": text[offset + len(word):context_end],
                        }
                        issues.append(issue)
            
            return issues
        except Exception as e:
            logger.error(f"Error with spell checker: {str(e)}", exc_info=True)
            return []
    
    # No tools available
    logger.warning("No grammar checking tools available")
    return []


def categorize_issues(issues):
    """
    Categorize issues by type for better UI presentation.
    
    Args:
        issues: List of detected issues
        
    Returns:
        dict: Issues organized by category
    """
    categorized = {
        "spelling": [],
        "grammar": [],
        "typos": [],
        "compounding": [],
    }
    
    for issue in issues:
        category_lower = issue['category'].lower()
        if category_lower in categorized:
            categorized[category_lower].append(issue)
        else:
            # Default to grammar for unknown categories
            categorized['grammar'].append(issue)
    
    return categorized


def post_process_transcription(transcribed_text):
    """
    Post-process transcribed text using grammar checking.
    Identifies typos, spelling errors, and contextually problematic words.
    
    Args:
        transcribed_text: Raw transcription from voice-to-text
        
    Returns:
        dict: Contains original text and detected issues with suggestions
    """
    try:
        logger.info("Post-processing transcription with grammar checking")
        
        # Detect grammar issues, typos, and spelling errors
        issues = detect_grammar_issues(transcribed_text)
        categorized = categorize_issues(issues)
        
        # Determine which tool was used
        tool_used = "languagetool" if GRAMMAR_TOOL_AVAILABLE else ("spellchecker" if SPELL_CHECKER_AVAILABLE else "none")
        
        return {
            "original_text": transcribed_text,
            "issues": categorized,
            "total_issues": len(issues),
            "grammar_tool_available": GRAMMAR_TOOL_AVAILABLE,
            "spell_checker_available": SPELL_CHECKER_AVAILABLE,
            "tool_used": tool_used
        }
    except Exception as e:
        logger.error(f"Error post-processing transcription: {str(e)}", exc_info=True)
        tool_used = "languagetool" if GRAMMAR_TOOL_AVAILABLE else ("spellchecker" if SPELL_CHECKER_AVAILABLE else "none")
        return {
            "original_text": transcribed_text,
            "issues": {"spelling": [], "grammar": [], "typos": [], "compounding": []},
            "error": str(e),
            "grammar_tool_available": GRAMMAR_TOOL_AVAILABLE,
            "spell_checker_available": SPELL_CHECKER_AVAILABLE,
            "tool_used": tool_used
        }


def apply_suggestions(text, corrections):
    """
    Apply user-selected corrections to the transcribed text.
    
    Args:
        text: Original transcribed text
        corrections: Dict mapping original terms to corrected terms
        
    Returns:
        str: Text with corrections applied
    """
    corrected_text = text
    for original, corrected in corrections.items():
        # Case-insensitive replacement
        corrected_text = corrected_text.replace(original, corrected)
    
    return corrected_text

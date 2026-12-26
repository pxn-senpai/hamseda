//! Automatic microphone gain control (WebRTC AGC2 via sonora).
//! Keeps quiet microphones audible and loud ones from clipping, so the level other people
//! hear stays steady without manual gain changes.

use sonora::config::{AdaptiveDigital, FixedDigital, GainController2, MaxProcessingRate, Pipeline};
use sonora::{AudioProcessing, Config, StreamConfig};

/// Samples per processing block: 10 ms at 48 kHz.
const BLOCK: usize = 480;

pub struct AutoGain {
	ap: AudioProcessing,
	input: Vec<f32>,
	output: Vec<f32>,
}

impl AutoGain {
	pub fn new() -> Self {
		let config = Config {
			// Process at 48 kHz so the full voice band is kept (the default is 32 kHz).
			pipeline: Pipeline {
				maximum_internal_processing_rate: MaxProcessingRate::Rate48kHz,
				..Default::default()
			},
			gain_controller2: Some(GainController2 {
				input_volume_controller: false,
				adaptive_digital: Some(AdaptiveDigital {
					headroom_db: 5.0,
					max_gain_db: 30.0,
					initial_gain_db: 6.0,
					max_gain_change_db_per_second: 6.0,
					max_output_noise_level_dbfs: -50.0,
				}),
				fixed_digital: FixedDigital::default(),
			}),
			..Default::default()
		};
		let ap = AudioProcessing::builder()
			.config(config)
			.capture_config(StreamConfig::new(48_000, 1))
			.render_config(StreamConfig::new(48_000, 1))
			.build();
		Self {
			ap,
			input: vec![0.0; BLOCK],
			output: vec![0.0; BLOCK],
		}
	}

	/// Applies automatic gain to a mono 48 kHz frame in place. The length must be a multiple
	/// of `BLOCK`; a shorter tail is left unchanged.
	pub fn process(&mut self, frame: &mut [f32]) {
		for chunk in frame.chunks_mut(BLOCK) {
			if chunk.len() != BLOCK {
				break;
			}
			self.input.copy_from_slice(chunk);
			if self.ap.process_capture_f32(&[&self.input], &mut [&mut self.output]).is_ok() {
				chunk.copy_from_slice(&self.output);
			}
		}
	}
}

#[cfg(test)]
mod tests {
	use super::*;

	fn rms(x: &[f32]) -> f64 {
		(x.iter().map(|s| (*s as f64).powi(2)).sum::<f64>() / x.len() as f64).sqrt()
	}

	fn tone(amp: f32, len: usize) -> Vec<f32> {
		(0..len)
			.map(|i| {
				let t = i as f32 / 48_000.0;
				let env = 0.5 + 0.5 * (2.0 * std::f32::consts::PI * 4.0 * t).sin();
				let mut v = 0.0;
				for h in 1..=8 {
					v += (2.0 * std::f32::consts::PI * 150.0 * h as f32 * t).sin() / h as f32;
				}
				amp * env * v * 0.5
			})
			.collect()
	}

	#[test]
	fn agc_lifts_quiet_speech_and_keeps_loud_speech() {
		let len = 48_000 * 4;
		let quiet = tone(0.02, len);
		let mut agc = AutoGain::new();
		let mut out = quiet.clone();
		for chunk in out.chunks_mut(960) {
			agc.process(chunk);
		}
		let q_before = rms(&quiet[len - 48_000..]);
		let q_after = rms(&out[len - 48_000..]);
		assert!(q_after > q_before * 2.0, "quiet speech should be lifted: {q_before} -> {q_after}");
		assert!(q_after < 0.5, "AGC should not over-amplify: {q_after}");

		let loud = tone(0.5, len);
		let mut agc = AutoGain::new();
		let mut out = loud.clone();
		for chunk in out.chunks_mut(960) {
			agc.process(chunk);
		}
		let l_before = rms(&loud[len - 48_000..]);
		let l_after = rms(&out[len - 48_000..]);
		assert!(l_after <= l_before * 1.1, "loud speech should not get louder: {l_before} -> {l_after}");
		assert!(l_after > l_before * 0.5, "loud speech should stay near its level: {l_before} -> {l_after}");
		assert!(out.iter().all(|s| s.abs() < 1.0), "AGC limiter must keep peaks below full scale");
	}

	#[test]
	fn silence_stays_silent() {
		let mut agc = AutoGain::new();
		let mut frame = vec![0.0f32; 960];
		for _ in 0..100 {
			agc.process(&mut frame);
		}
		assert!(frame.iter().all(|s| s.abs() < 1e-6));
	}
}

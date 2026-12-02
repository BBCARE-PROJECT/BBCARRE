package com.example.demo.service;

import com.example.demo.model.Review;
import com.example.demo.repository.ReviewRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ReviewService {

    @Autowired
    private ReviewRepository reviewRepository;

    public List<Review> getAllReviews() {
        return reviewRepository.findByVerifiedTrueOrderByRatingDesc();
    }

    public List<Review> getReviewsByNurse(String nurseId) {
        return reviewRepository.findByNurseId(nurseId);
    }

    public Review saveReview(Review review) {
        if (review.getReviewDate() == null || review.getReviewDate().isEmpty()) {
            review.setReviewDate(java.time.LocalDate.now().toString());
        }
        return reviewRepository.save(review);
    }

    public void deleteReview(Long id) {
        reviewRepository.deleteById(id);
    }
}

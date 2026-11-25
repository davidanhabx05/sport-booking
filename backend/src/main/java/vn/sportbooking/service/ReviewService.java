package vn.sportbooking.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.sportbooking.dto.Requests.ReviewRequest;
import vn.sportbooking.dto.Responses.ReviewDto;
import vn.sportbooking.entity.Booking;
import vn.sportbooking.entity.Enums;
import vn.sportbooking.entity.Review;
import vn.sportbooking.exception.ApiException;
import vn.sportbooking.repository.*;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final BookingRepository bookingRepository;

    @Transactional(readOnly = true)
    public List<ReviewDto> list(Long venueId) {
        return reviewRepository.findByVenue(venueId).stream().map(ReviewDto::of).toList();
    }

    /**
     * Đánh giá gắn với một đơn đặt sân: chỉ người đặt đơn đó, sau khi hết giờ chơi,
     * đơn đã thanh toán, và mỗi đơn chỉ được đánh giá một lần.
     */
    @Transactional
    public ReviewDto create(Long userId, Long venueId, ReviewRequest req) {
        Booking b = bookingRepository.findById(req.bookingId())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy đơn đặt sân"));
        if (!b.getUser().getId().equals(userId)) throw ApiException.forbidden("Chỉ người đặt sân mới được đánh giá");
        if (!b.getCourt().getVenue().getId().equals(venueId)) throw ApiException.badRequest("Đơn này không thuộc cụm sân");
        if (b.getStatus() != Enums.BookingStatus.CONFIRMED && b.getStatus() != Enums.BookingStatus.COMPLETED) {
            throw ApiException.badRequest("Chỉ đánh giá đơn đã thanh toán thành công");
        }
        if (b.getBookingDate().atTime(b.getEndTime()).isAfter(LocalDateTime.now())) {
            throw ApiException.badRequest("Chỉ đánh giá sau khi kết thúc giờ chơi");
        }
        if (reviewRepository.existsByBookingId(b.getId())) throw ApiException.conflict("Đơn này đã được đánh giá");

        Review r = Review.builder().booking(b).venue(b.getCourt().getVenue())
                .rating(req.rating()).comment(req.comment()).build();
        reviewRepository.save(r);
        return ReviewDto.of(reviewRepository.findById(r.getId()).orElseThrow());
    }
}
